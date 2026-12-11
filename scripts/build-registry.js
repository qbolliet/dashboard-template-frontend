#!/usr/bin/env node

// Construction du registry au format shadcn.
//
// Deux modes :
//
//   node scripts/build-registry.js --sync
//     Régénère registry/registry.json depuis registry/inventory.json et le
//     contenu de registry/examples/. La partie MÉCANIQUE (type, files,
//     dependencies, registryDependencies) est écrasée ; les champs ÉDITORIAUX
//     déjà rédigés (title, description, docs, categories, author, published)
//     sont préservés. C'est une logique de fichier de verrouillage :
//     registry.json est committé et se relit en revue de code.
//
//   node scripts/build-registry.js
//     Lit registry.json, échoue s'il est périmé vis-à-vis de l'inventaire ou
//     s'il rompt un invariant, puis émet :
//       - public/r/<name>.json  : items avec le contenu des fichiers inliné,
//                                 format attendu par `npx shadcn add <url>` ;
//       - public/r/registry.json: index sans contenu ;
//       - registry/__registry__.js : module associant chaque exemple à son
//                                 composant et à son code source brut. C'est
//                                 lui qui alimente <ComponentPreview>.
//
// Invariant central : TOUT fichier porte un `target` explicite, et les items
// sont publiés en `registry:item`. C'est ce couple qui les rend « universels »
// au sens de shadcn ≥ 2.9.0 — installables sans components.json ni détection de
// framework — et le `target` est la seule façon de préserver l'arborescence
// src/features/… dont dépendent tous les imports `@/`.
//
// Autre invariant : les `registryDependencies` sont réécrites en URLs absolues à
// l'émission. Dans la CLI shadcn, un nom nu désigne un item du registry
// OFFICIEL — « tokens-global » n'y existe pas, l'installation échouerait.

const fs = require('fs');
const path = require('path');

const { toAbsolute } = require('./lib/resolveImports');
const { REGISTRY_BASE_URL } = require('./lib/registryBaseUrl');

const INVENTORY_PATH = 'registry/inventory.json';
const REGISTRY_PATH = 'registry/registry.json';
const EXAMPLES_DIR = 'registry/examples';
const GENERATED_MODULE_PATH = 'registry/__registry__.js';
const OUTPUT_DIR = 'public/r';

const REGISTRY_NAME = 'dashboard-template';
// Source unique, partagée avec build-docs-index.js (ligne d'installation des pages de
// composant) : cf. scripts/lib/registryBaseUrl.js.
const BASE_URL = REGISTRY_BASE_URL;

const REGISTRY_SCHEMA = 'https://ui.shadcn.com/schema/registry.json';
const ITEM_SCHEMA = 'https://ui.shadcn.com/schema/registry-item.json';

// Item socle : tout autre item en dépend. C'est ce qui garantit qu'un composant
// installé isolément arrive avec ses variables CSS.
const TOKENS_ITEM = 'tokens-global';

// Unités présentes dans l'inventaire mais non publiables. `components-index`
// est un baril cassé (il importe './navigation', qui n'existe pas) : le
// distribuer donnerait un import mort chez le consommateur. `docs` est le chrome
// du site de documentation DE CE DÉPÔT (sidebar, sommaire, fil d'Ariane) : il
// habille le template, il n'a rien à faire dans le projet d'un tiers — et il
// dépend de modules générés au build (docs/__docs__.js) qui n'existeraient pas
// chez lui.
const EXCLUDED_UNITS = new Set(['components-index', 'docs']);

// Champs qu'un humain rédige dans registry.json et que --sync préserve. Tout
// le reste est dérivé de l'inventaire et régénéré sans état — `meta` compris,
// puisqu'il porte des drapeaux calculés (example, of, binaryAssets).
const EDITORIAL_FIELDS = ['title', 'description', 'docs', 'categories', 'author', 'published'];

// Ordre des clés dans registry.json, pour que les diffs restent lisibles.
const ITEM_KEY_ORDER = [
  'name', 'type', 'title', 'description', 'author', 'categories',
  'dependencies', 'registryDependencies', 'files', 'docs', 'meta', 'published',
];

// Extensions transportables dans un JSON. Le reste (jpg, png, woff…) doit être
// copié à la main par le consommateur, et l'item doit le dire dans `docs`.
const TEXT_ASSET_EXTENSIONS = new Set(['.svg', '.json', '.txt', '.md', '.css', '.scss']);

// =====================================================================
// OUTILS
// =====================================================================

const readJson = (repoPath) => JSON.parse(fs.readFileSync(toAbsolute(repoPath), 'utf8'));

const writeFile = (repoPath, contents) => {
  const absolute = toAbsolute(repoPath);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, contents, 'utf8');
};

/** Stable structural comparison, used by the staleness check. */
const stableStringify = (value) => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
};

const sortedUnique = (values) => [...new Set(values)].sort();

// =====================================================================
// DÉRIVATION DES ITEMS D'UNITÉ
// =====================================================================

/**
 * Maps an inventory unit type to a shadcn item type.
 *
 * The three base types (`registry:ui` for src/components/, `registry:block` for
 * features, `registry:file` for tokens) do not cover the `lib` units of the inventory:
 * those are split between `registry:hook` and `registry:lib`, the idiomatic types.
 *
 * @param {string} name - Unit name.
 * @param {string} unitType - Unit type (`component`, `feature`, `lib`, `tokens`).
 * @returns {string} The shadcn item type.
 */
const itemTypeOf = (name, unitType) => {
  if (unitType === 'component') return 'registry:ui';
  if (unitType === 'feature') return 'registry:block';
  if (unitType === 'tokens') return 'registry:file';
  return name.startsWith('hooks-') ? 'registry:hook' : 'registry:lib';
};

/**
 * Builds the `files` entry of a repository file.
 *
 * `target` mirrors the source path under `~/` (the root of the consuming project):
 * this is what makes the item universal, and the only way to keep the
 * `@/features/...` imports between installed files intact.
 *
 * @param {string} repoPath - File path, relative to the repository root.
 * @returns {{path: string, type: string, target: string}}
 */
const fileEntry = (repoPath) => ({
  path: repoPath,
  type: 'registry:file',
  target: `~/${repoPath}`,
});

/**
 * Derives the mechanical part of an item from an inventory unit.
 *
 * @param {string} name - Unit name.
 * @param {Object} unit - Unit as produced by build-inventory.js.
 * @param {string[]} warnings - Collector of non-fatal warnings.
 * @returns {Object} The derived fields of the item.
 */
const deriveUnitItem = (name, unit, warnings) => {
  const files = unit.files.map((file) => fileEntry(file.path));

  // Ressources publiques : seules celles qui sont du texte tiennent dans un
  // JSON. Les binaires (textures du globe) sont signalés, pas embarqués.
  const binaryAssets = [];
  for (const asset of unit.assets) {
    const repoPath = `public${asset}`;
    if (!fs.existsSync(toAbsolute(repoPath))) {
      warnings.push(`${name}: referenced asset is missing — ${repoPath}`);
      continue;
    }
    if (TEXT_ASSET_EXTENSIONS.has(path.extname(asset).toLowerCase())) {
      files.push(fileEntry(repoPath));
    } else {
      binaryAssets.push(repoPath);
    }
  }

  // Fichiers de configuration hors de src/ qu'un fichier de l'unité importe. Ils sont
  // portés dans l'item pour que validate() les refuse (règle 9) avec un message clair,
  // plutôt que de laisser l'import cassé chez le consommateur.
  for (const configPath of unit.externalConfig) {
    if (fs.existsSync(toAbsolute(configPath))) files.push(fileEntry(configPath));
    else warnings.push(`${name}: referenced config file is missing — ${configPath}`);
  }

  // Dépendances internes DIRECTES : la CLI shadcn résout récursivement, la
  // clôture transitive (internalResolved) ne ferait que gonfler le fichier.
  const registryDependencies = sortedUnique([
    ...unit.internal.filter((dep) => !EXCLUDED_UNITS.has(dep)),
    ...(name === TOKENS_ITEM ? [] : [TOKENS_ITEM]),
  ]);

  return {
    type: itemTypeOf(name, unit.type),
    dependencies: [...unit.npm].sort(),
    registryDependencies,
    files: files.sort((a, b) => a.path.localeCompare(b.path)),
    binaryAssets,
  };
};

// =====================================================================
// DÉRIVATION DES ITEMS D'EXEMPLE
// =====================================================================

/**
 * Extracts the metadata from the header comment block of an example.
 *
 * Expected format: a title, a description, then one or more `@item` tags naming the
 * registry items being demonstrated, and optionally `@asset /path/from/public.svg` tags
 * for the `public/` files the example serves itself (they are installed with it, under
 * the same path).
 *
 * Each `@item` becomes a dependency of the example, and the FIRST one names the item
 * whose documentation the example illustrates (`meta.of`). An `@of <item>` tag sets that
 * link without adding a dependency: the examples of the Pages section are attached to
 * the `pages` item that way, without pulling all its templates on install.
 *
 * ```
 * /**
 *  * Courbe simple
 *  *
 *  * Une série temporelle : x, y, un titre et un libellé d'axe.
 *  *
 *  * @item chart
 *  * @asset /flags/fr.svg
 *  *\/
 * ```
 *
 * Keeping the metadata in the file it describes avoids a second file to keep in sync.
 *
 * @param {string} source - Raw content of the example file.
 * @returns {{title: string, description: string, items: string[], assets: string[],
 *   of: (string|null)}}
 */
const parseExampleHeader = (source) => {
  const match = source.match(/\/\*\*([\s\S]*?)\*\//);
  if (!match) return { title: '', description: '', items: [], assets: [], of: null };

  // Retrait de l'indentation et de l'astérisque de gouttière de chaque ligne.
  const gutter = /^\s*\*? ?/;
  const lines = match[1].split('\n').map((line) => line.replace(gutter, '').trimEnd());

  const items = [];
  const assets = [];
  const prose = [];
  let of = null;
  for (const line of lines) {
    const tag = line.match(/^@item\s+(\S+)/);
    const asset = line.match(/^@asset\s+(\S+)/);
    const owner = line.match(/^@of\s+(\S+)/);
    if (tag) items.push(tag[1]);
    else if (asset) assets.push(asset[1]);
    else if (owner) of = owner[1];
    else if (!line.startsWith('@')) prose.push(line);
  }

  // Premier bloc non vide = titre ; bloc suivant = description.
  const paragraphs = prose
    .join('\n')
    .split(/\n\s*\n/)
    .map((block) => block.trim().replace(/\s*\n\s*/g, ' '))
    .filter(Boolean);

  return { title: paragraphs[0] || '', description: paragraphs[1] || '', items, assets, of };
};

/**
 * Lists the examples of registry/examples/ and derives one item from each.
 *
 * An example is a frozen use case: it is both shown in the documentation and
 * installable, hence its place in the registry.
 *
 * @param {string[]} warnings - Collector of non-fatal warnings.
 * @returns {Object[]} The example items, sorted by name.
 */
const deriveExampleItems = (warnings) => {
  const directory = toAbsolute(EXAMPLES_DIR);
  if (!fs.existsSync(directory)) return [];

  return fs
    .readdirSync(directory)
    .filter((entry) => entry.endsWith('.jsx'))
    .sort()
    .map((entry) => {
      const repoPath = `${EXAMPLES_DIR}/${entry}`;
      const name = entry.replace(/\.jsx$/, '');
      const header = parseExampleHeader(fs.readFileSync(toAbsolute(repoPath), 'utf8'));

      // L'exemple reste en PREMIER : emitGeneratedModule() lit `files[0]`. Les fichiers
      // de public/ qu'il déclare par `@asset` suivent, avec leur chemin d'origine pour
      // cible, de sorte que l'URL qu'il construit (`/flags/fr.svg`) résolve une fois installé.
      const assetFiles = header.assets.map((asset) => {
        const assetPath = `public${asset}`;
        if (!fs.existsSync(toAbsolute(assetPath))) {
          warnings.push(`${name}: declared @asset is missing — ${assetPath}`);
        }
        return fileEntry(assetPath);
      });

      return {
        name,
        type: 'registry:block',
        title: header.title,
        description: header.description,
        registryDependencies: sortedUnique([...header.items, TOKENS_ITEM]),
        dependencies: [],
        files: [{ path: repoPath, type: 'registry:file', target: `~/src/examples/${entry}` }, ...assetFiles],
        // `@of` l'emporte : rattachement sans dépendance (cf. parseExampleHeader).
        meta: { example: true, of: header.of || header.items[0] || null },
      };
    });
};

// =====================================================================
// MODE --sync : (RE)GÉNÉRATION DE registry.json
// =====================================================================

/**
 * Regenerates registry.json from the inventory and the examples, preserving the
 * editorial fields of the previous version.
 *
 * @returns {{registry: Object, warnings: string[], preserved: Object}}
 */
const syncRegistry = () => {
  const inventory = readJson(INVENTORY_PATH);
  const previous = fs.existsSync(toAbsolute(REGISTRY_PATH)) ? readJson(REGISTRY_PATH) : { items: [] };
  const previousByName = new Map((previous.items || []).map((item) => [item.name, item]));

  const warnings = [];
  const preserved = { title: 0, description: 0, docs: 0 };

  const unitItems = Object.entries(inventory.units)
    .filter(([name, unit]) => unit.distributable && !EXCLUDED_UNITS.has(name))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, unit]) => {
      const { binaryAssets, ...derived } = deriveUnitItem(name, unit, warnings);
      const item = { name, ...derived };

      if (binaryAssets.length > 0) {
        item.meta = { ...(item.meta || {}), binaryAssets };
      }
      return item;
    });

  const items = [...unitItems, ...deriveExampleItems(warnings)].map((item) => {
    const old = previousByName.get(item.name) || {};
    const merged = { ...item };

    // Réapplication des champs rédigés à la main. Un titre dérivé du fichier
    // (cas des exemples : il vient de leur commentaire de tête) l'emporte ; les
    // champs que la dérivation laisse vides retombent sur la valeur déjà présente dans registry.json.
    for (const field of EDITORIAL_FIELDS) {
      const derived = merged[field];
      if (derived === undefined || derived === '') {
        if (old[field] !== undefined) merged[field] = old[field];
      }
      if (field in preserved && merged[field] && merged[field] === old[field]) preserved[field] += 1;
    }

    return Object.fromEntries(
      ITEM_KEY_ORDER.filter((key) => merged[key] !== undefined && merged[key] !== '').map((key) => [key, merged[key]]),
    );
  });

  const registry = {
    $schema: REGISTRY_SCHEMA,
    name: REGISTRY_NAME,
    homepage: previous.homepage || 'https://github.com/qbolliet/dashboard-template-frontend',
    items,
  };

  return { registry, warnings, preserved };
};

// =====================================================================
// VALIDATIONS
// =====================================================================

/**
 * Checks the registry invariants. Every breach is fatal: an invalid registry installs
 * silently and breaks in the consuming project.
 *
 * @param {Object} registry - Content of registry.json.
 * @returns {string[]} The errors, empty when everything is valid.
 */
const validate = (registry) => {
  const errors = [];
  const items = registry.items || [];
  const names = new Set();
  const packageJson = readJson('package.json');
  const declaredPackages = new Set(Object.keys(packageJson.dependencies || {}));

  for (const item of items) {
    // 8 — unicité et forme du nom
    if (names.has(item.name)) errors.push(`duplicate item name: ${item.name}`);
    names.add(item.name);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.name)) {
      errors.push(`item name is not kebab-case: ${item.name}`);
    }

    for (const file of item.files || []) {
      // 1 — le fichier existe
      if (!fs.existsSync(toAbsolute(file.path))) {
        errors.push(`${item.name}: file not found — ${file.path}`);
      }
      // 5 — target explicite (invariant d'universalité)
      if (!file.target) {
        errors.push(`${item.name}: file without target — ${file.path} (the item would no longer be universal)`);
      }
      // 9 — aucune configuration du site : installée, elle écraserait celle du
      // consommateur (même chemin). Les données de config/ arrivent aux composants en
      // props, lues par la route de l'application.
      if (file.path.startsWith('config/')) {
        errors.push(
          `${item.name}: ships ${file.path}, which would overwrite the installing site's own file. `
          + 'Read it in the app (route, layout) and pass its data as a prop.',
        );
      }
    }

    // 3 — toute dépendance npm est déclarée dans package.json
    for (const dependency of item.dependencies || []) {
      if (!declaredPackages.has(dependency)) {
        errors.push(`${item.name}: npm dependency "${dependency}" is missing from package.json`);
      }
    }
  }

  for (const item of items) {
    // 2 — toute dépendance interne pointe vers un item déclaré
    for (const dependency of item.registryDependencies || []) {
      if (!names.has(dependency)) {
        errors.push(`${item.name}: undeclared registryDependency — ${dependency}`);
      }
    }
    // 4 — chaîne des tokens
    if (item.name !== TOKENS_ITEM && !(item.registryDependencies || []).includes(TOKENS_ITEM)) {
      errors.push(`${item.name}: does not depend on ${TOKENS_ITEM} (its CSS variables would not exist)`);
    }
  }

  // 6 — pas de cycle dans le graphe des dépendances internes
  const byName = new Map(items.map((item) => [item.name, item]));
  const state = new Map();
  const stack = [];
  const visit = (name) => {
    if (state.get(name) === 'done') return;
    if (state.get(name) === 'visiting') {
      errors.push(`registryDependencies cycle: ${[...stack.slice(stack.indexOf(name)), name].join(' -> ')}`);
      return;
    }
    state.set(name, 'visiting');
    stack.push(name);
    for (const dependency of byName.get(name)?.registryDependencies || []) {
      if (byName.has(dependency)) visit(dependency);
    }
    stack.pop();
    state.set(name, 'done');
  };
  for (const item of items) visit(item.name);

  return errors;
};

/**
 * Compares the mechanical part of registry.json with what the inventory would produce
 * today. This is the staleness check: registry.json is committed, and must be synced
 * again when the code moves.
 *
 * @param {Object} registry - Content of registry.json.
 * @returns {string[]} The differences, empty when the file is up to date.
 */
const detectDrift = (registry) => {
  const { registry: expected } = syncRegistry();
  const actualByName = new Map((registry.items || []).map((item) => [item.name, item]));
  const expectedByName = new Map(expected.items.map((item) => [item.name, item]));
  const drift = [];

  for (const name of expectedByName.keys()) {
    if (!actualByName.has(name)) drift.push(`missing item: ${name}`);
  }
  for (const name of actualByName.keys()) {
    if (!expectedByName.has(name)) drift.push(`obsolete item: ${name}`);
  }
  for (const [name, expectedItem] of expectedByName) {
    const actualItem = actualByName.get(name);
    if (!actualItem) continue;
    for (const field of ['type', 'dependencies', 'registryDependencies', 'files']) {
      if (stableStringify(actualItem[field]) !== stableStringify(expectedItem[field])) {
        drift.push(`${name}: "${field}" has changed`);
      }
    }
  }

  return drift;
};

// =====================================================================
// MODE NORMAL : ÉMISSION
// =====================================================================

/**
 * Emits an item ready for `npx shadcn add <url>`: file contents inlined, internal
 * dependencies rewritten as absolute URLs.
 *
 * The rewrite is not cosmetic: in the shadcn CLI, a bare name such as "tokens-global"
 * refers to an item of the OFFICIAL registry, not ours.
 *
 * @param {Object} item - Item as declared in registry.json.
 * @returns {Object} The resolved item.
 */
const resolveItem = (item) => ({
  $schema: ITEM_SCHEMA,
  name: item.name,
  // Type PUBLIÉ : « registry:item », la forme universelle. Vérifié en recette —
  // avec registry:ui / registry:block, la CLI lance sa détection de framework et
  // réclame un components.json au consommateur avant d'installer quoi que ce
  // soit ; avec registry:item + un target sur chaque fichier, elle installe
  // directement, sans components.json ni Tailwind.
  // Le type sémantique (ui / block / file / lib / hook) reste celui de
  // registry.json et survit dans `meta.kind` : c'est la taxonomie que lit la
  // documentation, elle n'a pas à obéir aux contraintes d'installation.
  type: 'registry:item',
  ...(item.title ? { title: item.title } : {}),
  ...(item.description ? { description: item.description } : {}),
  ...(item.author ? { author: item.author } : {}),
  dependencies: item.dependencies || [],
  registryDependencies: (item.registryDependencies || []).map((dep) => `${BASE_URL}/r/${dep}.json`),
  files: (item.files || []).map((file) => ({
    path: file.path,
    type: file.type,
    target: file.target,
    content: fs.readFileSync(toAbsolute(file.path), 'utf8'),
  })),
  ...(item.docs ? { docs: item.docs } : {}),
  ...(item.categories ? { categories: item.categories } : {}),
  meta: { ...item.meta, kind: item.type },
});

/**
 * Emits registry/__registry__.js, the bridge between the examples and the
 * documentation. Each entry carries the component (lazily loaded) AND its raw source,
 * read at build time, which <ComponentPreview> uses for its preview / code tabs.
 *
 * @param {Object[]} examples - The example items.
 */
const emitGeneratedModule = (examples) => {
  const entries = examples.map((item) => {
    const file = item.files[0];
    const source = fs.readFileSync(toAbsolute(file.path), 'utf8');
    const specifier = `./${path.posix.relative('registry', file.path)}`;

    return [
      `  ${JSON.stringify(item.name)}: {`,
      `    name: ${JSON.stringify(item.name)},`,
      `    item: ${JSON.stringify(item.meta?.of || null)},`,
      `    title: ${JSON.stringify(item.title || item.name)},`,
      `    description: ${JSON.stringify(item.description || '')},`,
      `    component: React.lazy(() => import(${JSON.stringify(specifier)})),`,
      // JSON.stringify plutôt qu'un littéral gabarit : le code source peut
      // contenir des backticks ou des `${…}` que rien ne devrait interpréter.
      `    code: ${JSON.stringify(source)},`,
      '  },',
    ].join('\n');
  });

  const byItem = new Map();
  for (const example of examples) {
    const owner = example.meta?.of;
    if (!owner) continue;
    if (!byItem.has(owner)) byItem.set(owner, []);
    byItem.get(owner).push(example.name);
  }

  const contents = `'use client';

// Généré par scripts/build-registry.js — NE PAS ÉDITER À LA MAIN.
//
// Associe chaque exemple de registry/examples/ à son composant et à son code
// source brut (lu au build). Alimente <ComponentPreview> dans la documentation.
//
// 'use client' est requis : React.lazy est appelé au niveau module et ce module
// est consommé par un composant interactif.

import * as React from 'react';

export const examples = {
${entries.join('\n')}
};

/** Noms d'exemples groupés par item de registry démontré. */
export const examplesByItem = ${JSON.stringify(
    Object.fromEntries([...byItem.entries()].sort(([a], [b]) => a.localeCompare(b))),
    null,
    2,
  )};

export default examples;
`;

  writeFile(GENERATED_MODULE_PATH, contents);
};

/**
 * Emits public/r/: one file per item plus the index.
 *
 * @param {Object} registry - Content of registry.json.
 * @returns {number} The number of items emitted.
 */
const emitRegistry = (registry) => {
  const published = (registry.items || []).filter((item) => item.published !== false);

  // Répertoire remis à zéro : un item renommé ne doit pas survivre en fantôme.
  const outputAbsolute = toAbsolute(OUTPUT_DIR);
  fs.rmSync(outputAbsolute, { recursive: true, force: true });
  fs.mkdirSync(outputAbsolute, { recursive: true });

  for (const item of published) {
    writeFile(`${OUTPUT_DIR}/${item.name}.json`, `${JSON.stringify(resolveItem(item), null, 2)}\n`);
  }

  // Index : même forme, sans le contenu des fichiers.
  const index = {
    $schema: REGISTRY_SCHEMA,
    name: registry.name,
    homepage: registry.homepage,
    items: published.map((item) => ({
      ...resolveItem(item),
      files: item.files.map(({ path: filePath, type, target }) => ({ path: filePath, type, target })),
    })),
  };
  writeFile(`${OUTPUT_DIR}/registry.json`, `${JSON.stringify(index, null, 2)}\n`);

  emitGeneratedModule(published.filter((item) => item.meta?.example));

  return published.length;
};

// =====================================================================
// POINT D'ENTRÉE
// =====================================================================

const fail = (title, messages) => {
  console.error(`\n✗ ${title}`);
  for (const message of messages) console.error(`  - ${message}`);
  console.error('');
  process.exit(1);
};

const main = () => {
  if (process.argv.includes('--sync')) {
    const { registry, warnings, preserved } = syncRegistry();
    writeFile(REGISTRY_PATH, `${JSON.stringify(registry, null, 2)}\n`);

    const fileCount = registry.items.reduce((total, item) => total + item.files.length, 0);
    console.log(`✓ ${REGISTRY_PATH} synced (${registry.items.length} items, ${fileCount} files)`);
    console.log(
      `  editorial fields preserved: ${preserved.title} title, ` +
        `${preserved.description} description, ${preserved.docs} docs`,
    );
    for (const warning of warnings) console.warn(`  ! ${warning}`);
    return;
  }

  if (!fs.existsSync(toAbsolute(REGISTRY_PATH))) {
    fail(`${REGISTRY_PATH} is missing`, ['Run `npm run build:registry -- --sync` to generate it.']);
  }

  const registry = readJson(REGISTRY_PATH);

  // Validation AVANT péremption : « ce registry est faux » est un diagnostic
  // plus utile que « ce registry est en retard », et un fichier supprimé du
  // disque produit les deux à la fois.
  const errors = validate(registry);
  if (errors.length > 0) fail('Invalid registry:', errors);

  const drift = detectDrift(registry);
  if (drift.length > 0) {
    fail(`${REGISTRY_PATH} is out of date with ${INVENTORY_PATH}:`, [
      ...drift,
      'Run `npm run build:registry -- --sync`.',
    ]);
  }

  // Non fatal : un item qui référence une texture binaire doit expliquer au
  // consommateur comment la récupérer, puisque le JSON ne peut pas la porter.
  for (const item of registry.items) {
    const binaries = item.meta?.binaryAssets;
    if (binaries?.length && !item.docs) {
      console.warn(
        `  ! ${item.name}: ${binaries.length} binary asset(s) cannot be shipped ` +
          `(${binaries.join(', ')}) and no "docs" field explains it.`,
      );
    }
  }

  const count = emitRegistry(registry);
  console.log(`✓ ${OUTPUT_DIR}/ emitted (${count} items) — base ${BASE_URL}`);
  console.log(`✓ ${GENERATED_MODULE_PATH} emitted`);
};

main();
