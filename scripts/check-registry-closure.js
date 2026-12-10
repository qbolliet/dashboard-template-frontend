#!/usr/bin/env node

// Garde-fou : un item du registry, installé seul avec ses registryDependencies, doit
// fonctionner (§1.3 de l'autonomie des items). Il ne lit donc rien qu'il n'installe pas.
//
// Pour chaque item de registry/registry.json qui n'est pas un exemple (composants,
// features, hooks, mais aussi tokens et lib : ce sont les partiels `@use`-és et les
// modules importés par les premiers), trois règles :
//
//   1. VARIABLES — toute `var(--x)` SANS repli lue dans un .scss de l'item est déclarée
//      (`--x:`) dans un fichier de l'item ou de sa fermeture transitive. Une déclaration
//      compte où qu'elle soit : `:root`, `[data-theme="dark"]`, `@media`, sélecteur de
//      composant, corps de mixin. La portée n'est pas analysée : on contrôle
//      l'installation, pas la cascade. Comptent aussi les variables posées en JavaScript
//      par la fermeture : clé littérale d'un objet (`style={{ '--x': … }}`) ou premier
//      argument de `.setProperty('--x', …)`. Dans `var(--a, var(--b))`, seule `--b` est
//      une lecture sans repli. Un nom interpolé (`var(--#{$n})`) n'est pas vérifiable :
//      il est compté à part, sans erreur.
//   2. CLASSES — aucune chaîne statique d'un attribut `className` ne désigne une classe
//      définie seulement dans un fichier de style non distribué (unité styles-app,
//      src/app/, documentation) et absente des .scss de la fermeture.
//   3. IMPORTS — tout import relatif ou aliasé (JS comme SCSS : @use, @forward, @import)
//      d'un fichier de l'item se résout vers un fichier de l'item ou de sa fermeture. Les
//      paquets npm ne sont pas concernés : build-registry les contrôle. Les arêtes entre
//      unités deviennent déjà des registryDependencies (build-inventory) ; cette règle
//      attrape ce que l'inventaire laisse passer en silence : une cible qu'aucun item ne
//      distribue (hors de ses racines) ou un import qui ne se résout pas.
//
// Chaque fichier est vérifié une seule fois, dans le contexte de l'item qui le possède.
// La fermeture d'un item contient celle de chacune de ses dépendances : un partiel valide
// pour son propriétaire l'est donc pour tout item qui l'`@use`. Conséquence : un partiel
// qui lit une variable que seul son consommateur pose (variable d'interface) lui donne un
// repli.
//
// Limites assumées : une classe rangée dans une variable avant le JSX n'est pas vue ; une
// `var(--x)` écrite dans une chaîne JavaScript n'est pas lue.
//
// Résolution des imports : celle de scripts/lib/resolveImports.js, partagée avec
// build-inventory (alias `@/`, partiels Sass `_x`, `_index`). Aucune règle n'est
// dupliquée ici.

const fs = require('fs');
const path = require('path');
const { Parser } = require('acorn');
const jsx = require('acorn-jsx');

const {
  parseJsFile,
  parseScssFile,
  resolveJsSpecifier,
  resolveScssSpecifier,
  stripScssComments,
  toAbsolute,
  walkAst,
} = require('./lib/resolveImports');

const JsxParser = Parser.extend(jsx());

const REGISTRY_PATH = 'registry/registry.json';
// Racine où chercher les feuilles de style non distribuées.
const STYLE_ROOT = 'src';
const JS_PARSABLE = /\.(?:js|jsx|mjs|cjs)$/;
const STYLE_FILE = /\.(?:scss|css)$/;
// Nombre maximal d'items cités dans une suggestion de dépendance.
const MAX_SUGGESTIONS = 3;

// Variables fournies par le navigateur ou par le site hôte, que l'item lit sans les
// déclarer. Vide : le navigateur ne fournit aucune propriété personnalisée, et
// check-fonts interdit déjà les tokens de police dans le code distribué. Avant d'ajouter
// une entrée, préférer un repli (`var(--x, …)`) : il documente la valeur attendue et
// garde l'item autonome. Forme : nom (avec ses deux tirets) → raison.
const HOST_PROVIDED = new Map();

// Défauts connus, que la correction ne tient pas en une ligne. Le contrôle les tolère et
// bloque tout nouveau cas. Une entrée qui ne correspond plus à aucun défaut fait échouer
// le script : la liste ne peut que rétrécir. Pas de numéro de ligne, pour qu'une
// retouche du fichier ne rende pas l'entrée périmée.
//   rule    : 'variable' | 'class' | 'import'
//   subject : `--nom`, `.classe` ou le spécificateur d'import tel qu'écrit
const I18N_REASON =
  'src/i18n/ is bound to the site configuration (config/site.config.json); no item distributes it.';
const i18nGap = (item, file, subject) => ({ rule: 'import', item, file, subject, reason: I18N_REASON });
const KNOWN_GAPS = [
  i18nGap('chart', 'src/features/chart/components/ChartLegend/SequentialLegend/SequentialLegend.jsx', '@/i18n/d3Locale'),
  i18nGap('chart', 'src/features/chart/utils/fieldTypes.js', '@/i18n/formats'),
  i18nGap('chart', 'src/features/chart/utils/formatters.js', '@/i18n/d3Locale'),
  i18nGap('globe', 'src/features/globe/utils/zFormat.js', '@/i18n/formats'),
  i18nGap('header', 'src/features/header/components/SearchBar/SearchBar.jsx', '@/i18n/config'),
  i18nGap('pages', 'src/page-templates/components/ContentPage/ContentPage.jsx', '@/i18n/config'),
  i18nGap('pages', 'src/page-templates/components/HomePage/homeConfig.js', '@/i18n/config'),
  i18nGap('pages', 'src/page-templates/components/IndicatorExplorer/IndicatorExplorer.jsx', '@/i18n/config'),
  i18nGap('pages', 'src/page-templates/components/IndicatorExplorer/IndicatorExplorer.jsx', '@/i18n/formats'),
  i18nGap('table', 'src/features/table/components/Table.jsx', '@/i18n/config'),
  i18nGap('table', 'src/features/table/components/Table.jsx', '@/i18n/formats'),
  i18nGap('table', 'src/features/table/components/TableFooter/TableFooter.jsx', '@/i18n/config'),
  i18nGap('table', 'src/features/table/components/TableFooter/TableFooter.jsx', '@/i18n/formats'),
];

// =====================================================================
// ANALYSE D'UN FICHIER
// =====================================================================

/**
 * Returns the 1-based line of a character offset.
 *
 * @param {string} text - Source text.
 * @param {number} offset - Character offset.
 * @returns {number} Line number.
 */
function lineAt(text, offset) {
  let line = 1;
  for (let index = 0; index < offset; index += 1) if (text[index] === '\n') line += 1;
  return line;
}

/**
 * Collects the class names a stylesheet defines, expanding `&-suffix` / `&__suffix`
 * against the enclosing rule. At-rules (`@media`, `@include`…) are transparent: a rule
 * nested in them still sees the classes of the rule around them.
 *
 * @param {string} source - Stylesheet without comments.
 * @returns {Set<string>} Class names, without the leading dot.
 */
function extractClasses(source) {
  const classes = new Set();
  // Pile des « dernières classes » de chaque règle ouverte : ce que `&` désigne dedans.
  const stack = [];
  const parentClasses = () => (stack.length > 0 ? stack[stack.length - 1] : []);
  let start = 0;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];

    // Chaînes et interpolations `#{…}` : leurs accolades ne délimitent aucun bloc.
    if (char === '"' || char === "'") {
      const close = source.indexOf(char, index + 1);
      if (close !== -1) index = close;
      continue;
    }
    if (char === '#' && source[index + 1] === '{') {
      const close = source.indexOf('}', index);
      if (close !== -1) index = close;
      continue;
    }

    if (char === ';') {
      start = index + 1;
    } else if (char === '}') {
      stack.pop();
      start = index + 1;
    } else if (char === '{') {
      const prelude = source.slice(start, index).trim();
      start = index + 1;
      if (prelude.startsWith('@')) {
        stack.push(parentClasses());
        continue;
      }

      const last = [];
      for (const part of prelude.replace(/\[[^\]]*\]/g, '').split(',')) {
        let partLast = [];
        // Un `&suffixe` concatène le suffixe à chaque classe du parent ; un `&` nu les
        // reprend telles quelles ; un `.classe` explicite se suffit.
        for (const match of part.matchAll(/&([\w-]*)|\.(-?[_a-zA-Z][\w-]*)/g)) {
          if (match[2] !== undefined) {
            classes.add(match[2]);
            partLast = [match[2]];
          } else {
            partLast = parentClasses().map((parent) => `${parent}${match[1]}`);
            if (match[1]) for (const name of partLast) classes.add(name);
          }
        }
        last.push(...partLast);
      }
      stack.push(last);
    }
  }

  return classes;
}

/**
 * Analyses a stylesheet: custom properties declared and read, classes defined, imports.
 *
 * @param {string} code - Raw stylesheet.
 * @returns {{declared: Set<string>, reads: Array<{name: string, line: number}>,
 *   dynamicReads: number, classes: Set<string>, classUses: Array,
 *   imports: Array<{specifier: string, line: number}>}} The analysis.
 */
function analyseStylesheet(code) {
  const source = stripScssComments(code);

  // Une déclaration ouvre une instruction : elle suit `{`, `;`, `}` ou le début du
  // fichier. Ce point d'ancrage écarte un modificateur BEM `&--actif:hover`.
  const declared = new Set();
  for (const match of source.matchAll(/(?:^|[{;}])\s*(--[A-Za-z0-9_-]+)\s*:/g)) declared.add(match[1]);

  // `var(--x)` fermée aussitôt : lecture sans repli. `var(--x, …)` n'y correspond pas, et
  // une `var(--y)` imbriquée dans son repli est trouvée pour elle-même.
  const reads = [];
  for (const match of source.matchAll(/var\(\s*(--[A-Za-z0-9_-]+)\s*\)/g)) {
    reads.push({ name: match[1], line: lineAt(source, match.index) });
  }
  const dynamicReads = [...source.matchAll(/var\(\s*--#\{/g)].length;

  const imports = parseScssFile(code).imports.map(({ specifier }) => ({
    specifier,
    line: lineOfSpecifier(code, specifier),
  }));

  return { declared, reads, dynamicReads, classes: extractClasses(source), classUses: [], imports };
}

/**
 * Finds the line where a module specifier is written, quotes included.
 *
 * @param {string} code - Raw source.
 * @param {string} specifier - Specifier as written.
 * @returns {number} Line number, 1 when not found.
 */
function lineOfSpecifier(code, specifier) {
  for (const quote of ["'", '"', '`']) {
    const offset = code.indexOf(`${quote}${specifier}${quote}`);
    if (offset !== -1) return lineAt(code, offset);
  }
  return 1;
}

/**
 * Lists the class tokens of a static string inside a `className` expression. In a
 * template literal, a token glued to an interpolation is partial and dropped.
 *
 * @param {Object} valueNode - AST of the attribute value.
 * @returns {Array<{name: string, line: number}>} Class tokens.
 */
function collectClassTokens(valueNode) {
  const tokens = [];
  const push = (text, line, { trimStart = false, trimEnd = false } = {}) => {
    const parts = text.split(/\s+/);
    // Un morceau collé à `${…}` (début ou fin sans espace) n'est qu'un fragment de nom.
    if (trimStart && !/^\s/.test(text)) parts.shift();
    if (trimEnd && !/\s$/.test(text)) parts.pop();
    for (const part of parts) {
      if (/^-?[_a-zA-Z][\w-]*$/.test(part)) tokens.push({ name: part, line });
    }
  };

  walkAst(valueNode, (node) => {
    if (node.type === 'Literal' && typeof node.value === 'string') {
      push(node.value, node.loc.start.line);
    } else if (node.type === 'TemplateLiteral') {
      node.quasis.forEach((quasi, index) => {
        push(quasi.value.cooked ?? '', quasi.loc.start.line, {
          trimStart: index > 0,
          trimEnd: index < node.quasis.length - 1,
        });
      });
    }
  });
  return tokens;
}

/**
 * Analyses a JavaScript/JSX module: custom properties it sets, class names it renders,
 * imports.
 *
 * @param {string} code - Raw source.
 * @param {string} file - Repo-relative path, for parse errors.
 * @returns {{declared: Set<string>, reads: Array, dynamicReads: number,
 *   classes: Set<string>, classUses: Array<{name: string, line: number}>,
 *   imports: Array<{specifier: string, line: number}>}} The analysis.
 */
function analyseModule(code, file) {
  let ast;
  try {
    ast = JsxParser.parse(code, {
      ecmaVersion: 'latest',
      sourceType: 'module',
      allowHashBang: true,
      allowAwaitOutsideFunction: true,
      locations: true,
    });
  } catch (error) {
    throw new Error(`Parse error in ${file}: ${error.message}`);
  }

  const declared = new Set();
  const classUses = [];
  const isCustomProperty = (node) => node?.type === 'Literal' && typeof node.value === 'string' && node.value.startsWith('--');

  walkAst(ast, (node) => {
    // `{ '--x': … }` : objet de style, passé tel quel ou étalé dans `style`.
    if (node.type === 'Property' && isCustomProperty(node.key)) declared.add(node.key.value);
    // `el.style.setProperty('--x', …)`.
    if (
      node.type === 'CallExpression'
      && node.callee.type === 'MemberExpression'
      && node.callee.property.name === 'setProperty'
      && isCustomProperty(node.arguments[0])
    ) {
      declared.add(node.arguments[0].value);
    }
    if (node.type === 'JSXAttribute' && node.name.name === 'className' && node.value) {
      classUses.push(...collectClassTokens(node.value));
    }
  });

  const imports = parseJsFile(code, toAbsolute(file)).imports.map(({ specifier }) => ({
    specifier,
    line: lineOfSpecifier(code, specifier),
  }));

  return { declared, reads: [], dynamicReads: 0, classes: new Set(), classUses, imports };
}

/**
 * Analyses any file an item ships. Other files (JSON, SVG…) contribute nothing.
 *
 * @param {string} file - Repo-relative path.
 * @param {string} code - Raw source.
 * @returns {?Object} The analysis, or null for a file of another kind.
 */
function analyse(file, code) {
  if (STYLE_FILE.test(file)) return analyseStylesheet(code);
  if (JS_PARSABLE.test(file)) return analyseModule(code, file);
  return null;
}

// =====================================================================
// CONTRÔLE
// =====================================================================

/**
 * Computes the transitive closure of an item, the item included.
 *
 * @param {string} name - Item name.
 * @param {Map<string, Object>} byName - Items by name.
 * @returns {Set<string>} Names of the item and of every item it depends on.
 */
function closureOf(name, byName) {
  const seen = new Set();
  const queue = [name];
  while (queue.length > 0) {
    const current = queue.pop();
    if (seen.has(current) || !byName.has(current)) continue;
    seen.add(current);
    queue.push(...(byName.get(current).registryDependencies || []));
  }
  return seen;
}

/**
 * Checks that every registry item only reads what it installs.
 *
 * @param {Object} project - What to check.
 * @param {Array<Object>} project.items - Items of registry.json.
 * @param {function(string): ?string} project.readSource - Returns a file's contents,
 *   or null when it does not exist.
 * @param {function(string, string): {kind: string, path?: string}} project.resolveImport -
 *   Resolves a specifier written in a file, as scripts/lib/resolveImports.js does.
 * @param {Array<string>} project.styleFiles - Every stylesheet under src/, distributed or not.
 * @param {Map<string, string>} [project.hostProvided] - Custom properties the host provides.
 * @param {Array<Object>} [project.knownGaps] - Tolerated problems.
 * @returns {{problems: Array<Object>, staleGaps: Array<Object>, stats: Object}} Problems
 *   left after the known gaps, known gaps that matched nothing, and counters.
 */
function checkRegistry({ items, readSource, resolveImport, styleFiles, hostProvided = new Map(), knownGaps = [] }) {
  const checked = items.filter((item) => !item.meta?.example && item.published !== false);
  const byName = new Map(checked.map((item) => [item.name, item]));

  // Propriétaire de chaque fichier distribué.
  const ownerOf = new Map();
  for (const item of checked) for (const file of item.files || []) ownerOf.set(file.path, item.name);

  const cache = new Map();
  const analysisOf = (file) => {
    if (!cache.has(file)) {
      const code = readSource(file);
      cache.set(file, code === null ? null : analyse(file, code));
    }
    return cache.get(file);
  };

  // Classes des feuilles de style que rien ne distribue → fichiers qui les définissent.
  const undistributedClasses = new Map();
  for (const file of styleFiles) {
    if (ownerOf.has(file)) continue;
    for (const name of analysisOf(file)?.classes || []) {
      if (!undistributedClasses.has(name)) undistributedClasses.set(name, []);
      undistributedClasses.get(name).push(file);
    }
  }

  // Items qui déclarent ou définissent un nom : alimente les suggestions, les plus
  // petits d'abord (une dépendance légère est la meilleure suggestion).
  const providersOf = (predicate) => checked
    .filter((item) => (item.files || []).some((file) => predicate(analysisOf(file.path))))
    .sort((a, b) => a.files.length - b.files.length || a.name.localeCompare(b.name))
    .map((item) => item.name);

  const problems = [];
  const seen = new Set();
  const report = (problem) => {
    const key = `${problem.rule}|${problem.item}|${problem.file}|${problem.line}|${problem.subject}`;
    if (seen.has(key)) return;
    seen.add(key);
    problems.push(problem);
  };
  const stats = { items: checked.length, files: 0, reads: 0, dynamicReads: 0, classes: 0, imports: 0 };

  for (const item of checked) {
    const closure = closureOf(item.name, byName);
    const closureFiles = new Set();
    const declared = new Set(hostProvided.keys());
    const defined = new Set();
    for (const name of closure) {
      for (const file of byName.get(name).files || []) {
        closureFiles.add(file.path);
        const analysis = analysisOf(file.path);
        if (!analysis) continue;
        for (const variable of analysis.declared) declared.add(variable);
        for (const className of analysis.classes) defined.add(className);
      }
    }

    for (const { path: file } of item.files || []) {
      const analysis = analysisOf(file);
      if (!analysis) continue;
      stats.files += 1;
      stats.dynamicReads += analysis.dynamicReads;

      // Règle 1 — variables.
      for (const { name, line } of analysis.reads) {
        stats.reads += 1;
        if (declared.has(name)) continue;
        const providers = providersOf((other) => other?.declared.has(name));
        report({
          rule: 'variable',
          item: item.name,
          file,
          line,
          subject: name,
          message: `reads var(${name}) without a fallback, but nothing in the item's closure declares it.`,
          hint: providers.length > 0
            ? `Declared by: ${providers.slice(0, MAX_SUGGESTIONS).join(', ')}. Make it a dependency (@use or import `
              + `one of its files, then npm run build:registry -- --sync), or add a fallback: var(${name}, …).`
            : `No distributed item declares it. Declare it in the item, or add a fallback: var(${name}, …).`,
        });
      }

      // Règle 2 — classes globales non distribuées.
      for (const { name, line } of analysis.classUses) {
        stats.classes += 1;
        if (!undistributedClasses.has(name) || defined.has(name)) continue;
        const providers = providersOf((other) => other?.classes.has(name));
        report({
          rule: 'class',
          item: item.name,
          file,
          line,
          subject: `.${name}`,
          message: `uses the global class .${name}, defined only in ${undistributedClasses.get(name).join(', ')}, which no item distributes.`,
          hint: (providers.length > 0
            ? `Also defined by: ${providers.slice(0, MAX_SUGGESTIONS).join(', ')}, outside the item's closure. `
            : '')
            + 'Style a class of the component instead; to hide text visually, apply the visually-hidden mixin '
            + '(src/styles/utils/visually-hidden.scss) or use the VisuallyHidden component.',
        });
      }

      // Règle 3 — imports.
      for (const { specifier, line } of analysis.imports) {
        const resolved = resolveImport(specifier, file);
        if (resolved.kind === 'npm' || resolved.kind === 'builtin') continue;
        stats.imports += 1;
        if (resolved.kind !== 'file') {
          report({
            rule: 'import',
            item: item.name,
            file,
            line,
            subject: specifier,
            message: `imports '${specifier}', which does not resolve to any file.`,
            hint: 'Fix the path, or remove the import.',
          });
          continue;
        }
        if (closureFiles.has(resolved.path)) continue;
        const owner = ownerOf.get(resolved.path);
        report({
          rule: 'import',
          item: item.name,
          file,
          line,
          subject: specifier,
          message: owner
            ? `imports '${specifier}' → ${resolved.path}, which belongs to ${owner}, outside the item's closure.`
            : `imports '${specifier}' → ${resolved.path}, which no item distributes.`,
          hint: owner
            ? 'Run npm run build:inventory, then npm run build:registry -- --sync, to record the dependency.'
            : 'Assign the file to a unit in scripts/build-inventory.js, or remove the import.',
        });
      }
    }
  }

  // Exceptions connues : appariées sans tenir compte de la ligne.
  const matches = (gap, problem) => gap.rule === problem.rule
    && gap.item === problem.item
    && gap.file === problem.file
    && gap.subject === problem.subject;
  const staleGaps = knownGaps.filter((gap) => !problems.some((problem) => matches(gap, problem)));
  const remaining = problems.filter((problem) => !knownGaps.some((gap) => matches(gap, problem)));
  stats.knownGaps = knownGaps.length - staleGaps.length;

  return { problems: remaining, staleGaps, stats };
}

// =====================================================================
// RAPPORT
// =====================================================================

/**
 * Renders the result of {@link checkRegistry} for the console.
 *
 * @param {{problems: Array<Object>, staleGaps: Array<Object>, stats: Object}} result -
 *   Result of the check.
 * @returns {{ok: boolean, text: string}} Whether the check passed, and the report.
 */
function formatReport({ problems, staleGaps, stats }) {
  if (problems.length === 0 && staleGaps.length === 0) {
    const dynamic = stats.dynamicReads > 0 ? `, ${stats.dynamicReads} interpolated read(s) not checked` : '';
    return {
      ok: true,
      text: `check-registry-closure: OK — ${stats.items} items, ${stats.files} files, ${stats.reads} variable reads, `
        + `${stats.classes} class names, ${stats.imports} imports (${stats.knownGaps} known gaps${dynamic}).`,
    };
  }

  const lines = [];
  if (problems.length > 0) {
    const byItem = new Map();
    for (const problem of problems) {
      if (!byItem.has(problem.item)) byItem.set(problem.item, []);
      byItem.get(problem.item).push(problem);
    }
    lines.push(`check-registry-closure: ${problems.length} problem(s) in ${byItem.size} item(s).`, '');
    for (const [item, list] of [...byItem].sort(([a], [b]) => a.localeCompare(b))) {
      lines.push(`  ${item}`);
      list.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
      for (const problem of list) {
        lines.push(`    ${problem.file}:${problem.line} — ${problem.message}`);
        lines.push(`      ${problem.hint}`);
      }
    }
  }
  if (staleGaps.length > 0) {
    if (lines.length > 0) lines.push('');
    lines.push('check-registry-closure: stale known gaps — they match no problem anymore; remove them from KNOWN_GAPS:');
    for (const gap of staleGaps) lines.push(`  ${gap.rule} · ${gap.item} · ${gap.file} · ${gap.subject}`);
  }
  lines.push(
    '',
    'An item installed with its registryDependencies must not read a custom property, a class or a module '
      + 'it does not install (see CONTRIBUTING.md, "Adding a component to the registry").',
  );
  return { ok: false, text: lines.join('\n') };
}

// =====================================================================
// POINT D'ENTRÉE
// =====================================================================

/**
 * Lists the stylesheets under a directory.
 *
 * @param {string} repoDir - Repo-relative directory.
 * @returns {Array<string>} Repo-relative POSIX paths.
 */
function listStylesheets(repoDir) {
  const absolute = toAbsolute(repoDir);
  if (!fs.existsSync(absolute)) return [];
  const files = [];
  for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
    const child = `${repoDir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.next')) continue;
      files.push(...listStylesheets(child));
    } else if (STYLE_FILE.test(entry.name)) {
      files.push(child);
    }
  }
  return files;
}

/**
 * Builds the project to check from the repository on disk.
 *
 * @returns {Object} The argument of {@link checkRegistry}.
 */
function loadProject() {
  const registry = JSON.parse(fs.readFileSync(toAbsolute(REGISTRY_PATH), 'utf8'));
  return {
    items: registry.items || [],
    readSource: (file) => (fs.existsSync(toAbsolute(file)) ? fs.readFileSync(toAbsolute(file), 'utf8') : null),
    resolveImport: (specifier, file) => (path.extname(file) === '.scss'
      ? resolveScssSpecifier(specifier, toAbsolute(file))
      : resolveJsSpecifier(specifier, toAbsolute(file))),
    styleFiles: listStylesheets(STYLE_ROOT),
    hostProvided: HOST_PROVIDED,
    knownGaps: KNOWN_GAPS,
  };
}

function main() {
  const { ok, text } = formatReport(checkRegistry(loadProject()));
  if (ok) {
    console.log(text);
    return;
  }
  console.error(text);
  process.exit(1);
}

if (require.main === module) main();

module.exports = { checkRegistry, formatReport, extractClasses, analyseStylesheet, analyseModule };
