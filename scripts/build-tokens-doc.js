#!/usr/bin/env node

// =================================================================
// TOKENS GLOBAUX — src/styles/globals/**/*.scss → docs/__tokens-global__.json
// =================================================================
// Lit les tokens GLOBAUX du design system et émet le JSON que les planches de la section
// Design system importent (<ColorRoles>, <TypeScale>, <SpacingScale>…, dans
// src/features/docs/components/foundations/). Les pages Couleurs, Typographie et
// Espacements n'écrivent donc aucune valeur : elles affichent celles du code. Même famille
// que scripts/build-docs-index.js et scripts/build-props-doc.js : CommonJS, sans
// dépendance, câblé dans `generate` (donc `dev:docs` et `build:docs`) et `verify`.
//
// DEUX RÔLES, DEUX PÉRIMÈTRES :
//   • la SORTIE se limite aux trois sources globales (GLOBAL_SOURCES) : aucun token de
//     feature ni de composant n'apparaît dans les planches ;
//   • le CONTRÔLE DE CONFLITS balaye tout src/ : une propriété déclarée dans plusieurs
//     fichiers de tokens est une erreur de conception, et `--strict` (câblé dans `verify`)
//     sort en 1 dans ce cas.
//
// Le fichier est COMMITÉ : les pages le lisent par `import`, il doit exister sans
// génération préalable. D'où l'absence de tout horodatage dans la sortie, qui produirait
// un diff à chaque exécution.
//
// ⚠️ CE PARSEUR LIT DU SCSS, PAS DU CSS. Trois pièges, tous rencontrés pour de vrai :
//
//   1. LES COMMENTAIRES NE PILOTENT PAS LE PARSEUR. `StatCard/_colors.scss` porte en
//      en-tête la phrase « Aucun bloc [data-theme="dark"] : … ». Un grep naïf le compte
//      donc parmi les fichiers à surcharge sombre, et se trompe. Les commentaires sont
//      retirés AVANT toute analyse — même précaution, et même raison, que dans
//      scripts/check-palette-sync.js.
//   2. LES BLOCS SONT IMBRIQUÉS. `@include breakpoint-down('medium') { :root { … } }`
//      redéclare des tokens à un palier d'écran. Ces variantes sont relevées à part
//      (`responsive`), jamais confondues avec la valeur de base.
//   3. LES NOMS PEUVENT ÊTRE INTERPOLÉS. typography.scss génère --breakpoint-* par
//      `@each` sur $breakpoints-down-px. La boucle est dépliée en lisant le map à sa
//      source ; toute AUTRE interpolation est émise avec `generated: true` et un
//      avertissement, jamais perdue en silence.

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.join(__dirname, '..');
const SRC_DIR = path.join(PROJECT_ROOT, 'src');
const OUTPUT_PATH = path.join(PROJECT_ROOT, 'docs/__tokens-global__.json');
const BREAKPOINTS_PATH = path.join(SRC_DIR, 'styles/utils/breakpoints.scss');

// Les trois sources de la couche globale, dans l'ordre de la cascade : primitives, puis
// rôles sémantiques, puis échelles de typographie et de mise en page. Un chemin finissant
// par '/' désigne un dossier entier. Les autres fichiers de src/styles/globals/
// (resets.scss, accessibility.scss) règlent des balises, ils ne publient pas de tokens.
const GLOBAL_SOURCES = [
    'src/styles/globals/primitives/',
    'src/styles/globals/tokens/',
    'src/styles/globals/typography.scss',
];

// `--strict` fait sortir en 1 dès qu'un conflit est détecté. Câblé dans `verify`
// seulement : `dev:docs` et `build:docs` ne doivent pas casser sur un point de documentation.
const STRICT = process.argv.includes('--strict');

const REM_IN_PX = 16;
const MAX_DEPTH = 12;

const warnings = [];

/**
 * Records a non-fatal problem, reported once at the end of the run.
 *
 * @param {string} message - What went wrong.
 * @returns {void}
 */
const warn = (message) => { warnings.push(message); };

// =================================================================
// 1. LECTURE DES FICHIERS
// =================================================================

/**
 * Recursively lists every .scss file under a directory.
 *
 * @param {string} dir - Directory to walk.
 * @param {string} [prefix=''] - Accumulated path relative to the walk root.
 * @returns {string[]} Slash-separated paths relative to the walk root.
 */
const listScss = (dir, prefix = '') => {
    // Tri explicite : l'ordre de readdir dépend du système de fichiers, et c'est lui qui
    // fixe l'ordre des tokens dans un fichier commité.
    const entries = fs.readdirSync(dir, { withFileTypes: true })
        .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

    return entries.flatMap((entry) => {
        // Séparateur normalisé sur '/' dès la construction : tout le script raisonne en
        // chemins POSIX, y compris ceux qu'il émet dans le JSON.
        const relative = prefix ? `${prefix}/${entry.name}` : entry.name;

        if (entry.isDirectory()) return listScss(path.join(dir, entry.name), relative);
        return entry.name.endsWith('.scss') ? [relative] : [];
    });
};

/**
 * Strips SCSS comments from a source file.
 *
 * Block comments first, then line comments. The `//` of a line comment must not be
 * preceded by a colon, otherwise a `url(https://…)` would be truncated mid-value.
 *
 * @param {string} source - Raw file content.
 * @returns {string} The same source, comments blanked out.
 */
const stripComments = (source) => source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');

/**
 * Reads the `$breakpoints-down-px` Sass map, source of truth for the screen thresholds.
 *
 * @returns {Object<string, number>} Breakpoint name → max-width in pixels.
 */
const readBreakpoints = () => {
    const source = stripComments(fs.readFileSync(BREAKPOINTS_PATH, 'utf8'));
    const block = /\$breakpoints-down-px\s*:\s*\(([\s\S]*?)\)\s*;/.exec(source);
    if (!block) {
        warn(`${path.relative(PROJECT_ROOT, BREAKPOINTS_PATH)} : map $breakpoints-down-px introuvable, les tokens --breakpoint-* seront manquants.`);
        return {};
    }

    const map = {};
    for (const entry of block[1].matchAll(/'([\w-]+)'\s*:\s*(\d+)/g)) map[entry[1]] = Number(entry[2]);
    return map;
};

const BREAKPOINTS = readBreakpoints();

// =================================================================
// 2. ANALYSE D'UN FICHIER
// =================================================================

/**
 * Describes the media context a declaration sits in, in human-readable form.
 *
 * @param {string} raw - The at-rule text, e.g. `@include breakpoint-down('medium')`.
 * @returns {{raw: string, label: string}} The context and a readable label.
 */
const describeMedia = (raw) => {
    const down = /breakpoint-down\(\s*['"]([\w-]+)['"]\s*\)/.exec(raw);
    if (down && BREAKPOINTS[down[1]] !== undefined) {
        return { raw, label: `≤ ${BREAKPOINTS[down[1]]}px (${down[1]})` };
    }

    const up = /breakpoint\(\s*['"]([\w-]+)['"]\s*\)/.exec(raw);
    if (up) {
        // Les bornes hautes commencent juste après la fin du palier précédent (cf. le
        // « + 1 » de $breakpoints-up-px) ; on retrouve le seuil par le même décalage.
        const previous = { medium: 'small', large: 'medium', xlarge: 'large' }[up[1]];
        const px = BREAKPOINTS[previous];
        if (px !== undefined) return { raw, label: `≥ ${px + 1}px (${up[1]})` };
    }

    return { raw, label: raw.replace(/^@\w+\s*/, '') };
};

/**
 * Tells whether a selector declares tokens on the document root.
 *
 * `:root, [data-theme]` is the repository's base form: the second selector is what makes
 * a token overridable on any subtree (cf. PreviewFrame.jsx). Both halves are root forms.
 *
 * @param {string} selector - The selector text.
 * @returns {boolean} True when every comma-separated part is a root form.
 */
const isRootSelector = (selector) => selector
    .split(',')
    .every((part) => /^(:root|\[data-theme\])$/.test(part.trim()));

/**
 * Tells whether a selector is the dark-theme override block.
 *
 * @param {string} selector - The selector text.
 * @returns {boolean} True when every comma-separated part targets `[data-theme="dark"]`.
 */
const isDarkSelector = (selector) => selector
    .split(',')
    .every((part) => /^\[data-theme=["']dark["']\]$/.test(part.trim()));

/**
 * Expands an `@each` loop over the breakpoints map, the only generated declaration
 * of the repository.
 *
 * @param {string} loop - The `@each` header text.
 * @param {string} name - Declaration name, possibly interpolated.
 * @param {string} value - Declaration value, possibly interpolated.
 * @returns {Array<{name: string, value: string}>|null} The expanded declarations, or
 *   null when the loop is not one this script knows how to unroll.
 */
const expandEach = (loop, name, value) => {
    const header = /@each\s+\$([\w-]+)\s*,\s*\$([\w-]+)\s+in\s+[\w.]*\$breakpoints-down-px/.exec(loop);
    if (!header) return null;

    const [, keyVar, valueVar] = header;
    const substitute = (text, key, px) => text
        .replace(new RegExp(`#\\{\\s*\\$${keyVar}\\s*\\}`, 'g'), key)
        .replace(new RegExp(`#\\{\\s*\\$${valueVar}\\s*\\}`, 'g'), String(px));

    return Object.entries(BREAKPOINTS).map(([key, px]) => ({
        name: substitute(name, key, px),
        value: substitute(value, key, px),
    }));
};

/**
 * Parses one SCSS file into a flat list of custom-property declarations.
 *
 * Walks the source character by character while keeping a stack of the block openers, so
 * that a declaration always knows the selector AND the media query it sits in. `#{…}`
 * interpolation is consumed as plain text: its braces must not be mistaken for a block.
 *
 * @param {string} file - Project-relative path, used in the emitted records.
 * @param {string} source - Raw file content.
 * @returns {Array<Object>} One record per declaration.
 */
const parseFile = (file, source) => {
    const code = stripComments(source);
    const declarations = [];
    const stack = [];

    let buffer = '';

    /**
     * Files one buffered statement, if it declares a custom property.
     *
     * @returns {void}
     */
    const flush = () => {
        const statement = buffer.trim();
        buffer = '';

        const match = /^(--[\w-]+|--[\w-]*#\{[\s\S]*?\}[\w-]*)\s*:\s*([\s\S]+)$/.exec(statement);
        if (!match) return;

        const rawName = match[1];
        // Espaces normalisés : un calc() long est écrit sur plusieurs lignes dans le
        // SCSS, et ces retours à la ligne n'ont aucun sens dans une valeur affichée.
        const rawValue = match[2].replace(/\s+/g, ' ').trim();

        // Contexte : le sélecteur le plus proche, et toutes les media queries traversées.
        const selector = [...stack].reverse().find((entry) => !entry.startsWith('@')) ?? ':root';
        const medias = stack.filter((entry) => /^@(media|include\s+breakpoint)/.test(entry));
        const loop = stack.find((entry) => entry.startsWith('@each'));

        const pairs = rawName.includes('#{')
            ? expandEach(loop ?? '', rawName, rawValue)
            : [{ name: rawName, value: rawValue }];

        if (!pairs) {
            warn(`${file} : déclaration à nom interpolé non dépliée « ${rawName} » — émise telle quelle.`);
            declarations.push({ file, name: rawName, value: rawValue, selector, medias, generated: true });
            return;
        }

        for (const pair of pairs) {
            declarations.push({
                file,
                name: pair.name,
                value: pair.value,
                selector,
                medias: medias.map(describeMedia),
                generated: rawName.includes('#{') || undefined,
            });
        }
    };

    for (let i = 0; i < code.length; i += 1) {
        const char = code[i];

        // Interpolation : recopiée telle quelle, ses accolades n'ouvrent aucun bloc.
        if (char === '#' && code[i + 1] === '{') {
            const end = code.indexOf('}', i);
            if (end === -1) break;
            buffer += code.slice(i, end + 1);
            i = end;
            continue;
        }

        if (char === '{') {
            stack.push(buffer.trim().replace(/\s+/g, ' '));
            buffer = '';
        } else if (char === '}') {
            flush();
            stack.pop();
        } else if (char === ';') {
            flush();
        } else {
            buffer += char;
        }
    }

    return declarations;
};

// =================================================================
// 3. PÉRIMÈTRES — tokens publiés, tokens globaux
// =================================================================

/**
 * Tells whether a file belongs to the published token surface, checked for conflicts.
 *
 * The other `.scss` files also declare custom properties (≈190 of them, e.g.
 * `--nav-parent-pad-x-left` in SidebarGroup.scss), but those are local to a rule rather
 * than part of the cascade a third party overrides: redeclaring one is not a conflict.
 *
 * @param {string} file - Project-relative path of the file.
 * @returns {boolean} True when the file declares cascade tokens.
 */
const isPublished = (file) => file.startsWith('src/styles/globals/')
    || /\/_(tokens|colors)\.scss$/.test(file);

/**
 * Tells whether a file is one of the global token sources emitted for the docs.
 *
 * @param {string} file - Project-relative path of the file.
 * @returns {boolean} True for the primitives, the semantic tokens and typography.scss.
 */
const isGlobal = (file) => GLOBAL_SOURCES.some((source) => (
    source.endsWith('/') ? file.startsWith(source) : file === source
));

// =================================================================
// 4. VALEURS — références, calcul, nature
// =================================================================

/**
 * Extracts the top-level `var()` references of a value.
 *
 * Hand-rolled rather than done with a regex: `var(--a, var(--b))` nests, and the
 * fallback is the value actually applied while the referenced token is undefined.
 *
 * @param {string} value - A declaration value.
 * @returns {Array<{name: string, fallback: (string|null)}>} The references, in order.
 */
const parseVarRefs = (value) => {
    const refs = [];

    for (let i = value.indexOf('var('); i !== -1; i = value.indexOf('var(', i + 1)) {
        let depth = 0;
        let end = -1;

        for (let j = i + 3; j < value.length; j += 1) {
            if (value[j] === '(') depth += 1;
            else if (value[j] === ')') {
                depth -= 1;
                if (depth === 0) { end = j; break; }
            }
        }
        if (end === -1) break;

        const inner = value.slice(i + 4, end);
        // Virgule de PREMIER niveau uniquement : celle de `var(--a, var(--b, 1rem))`
        // sépare le nom du repli, celles imbriquées appartiennent au repli.
        let comma = -1;
        let nested = 0;
        for (let j = 0; j < inner.length; j += 1) {
            if (inner[j] === '(') nested += 1;
            else if (inner[j] === ')') nested -= 1;
            else if (inner[j] === ',' && nested === 0) { comma = j; break; }
        }

        const name = (comma === -1 ? inner : inner.slice(0, comma)).trim();
        const fallback = comma === -1 ? null : inner.slice(comma + 1).trim();
        if (name.startsWith('--')) refs.push({ name, fallback });
    }

    return refs;
};

/**
 * Evaluates a length expression to pixels.
 *
 * Deliberately conservative: it returns null the moment it meets anything it cannot
 * reduce with certainty (percentages, colours, shadows, unknown units). The page then
 * simply shows nothing rather than a wrong number.
 *
 * @param {string} expression - A value with every `var()` already substituted.
 * @returns {{value: number, unit: string}|null} The reduced quantity, or null.
 */
const evaluate = (expression) => {
    // `calc()` imbriqué : la parenthèse suffit, les règles de priorité sont les mêmes.
    const source = expression.replace(/calc\(/g, '(').replace(/!important/g, '').trim();
    const tokens = source.match(/\d*\.?\d+[a-z%]*|[()+\-*/]/g);
    if (!tokens || tokens.join('').length !== source.replace(/\s+/g, '').length) return null;

    let cursor = 0;

    /**
     * Reads a parenthesised group or a single quantity.
     *
     * @returns {{value: number, unit: string}|null} The parsed quantity.
     */
    const readAtom = () => {
        const token = tokens[cursor];
        if (token === undefined) return null;

        if (token === '(') {
            cursor += 1;
            const inner = readSum();
            if (tokens[cursor] !== ')') return null;
            cursor += 1;
            return inner;
        }

        // Signe unaire : `calc(-1 * var(--x))` et les valeurs négatives.
        if (token === '-' || token === '+') {
            cursor += 1;
            const atom = readAtom();
            return atom && { value: token === '-' ? -atom.value : atom.value, unit: atom.unit };
        }

        const quantity = /^(\d*\.?\d+)([a-z%]*)$/.exec(token);
        if (!quantity) return null;
        cursor += 1;

        const number = Number(quantity[1]);
        const unit = quantity[2];

        if (unit === '' ) return { value: number, unit: '' };
        if (unit === 'px') return { value: number, unit: 'px' };
        // `em` est ramené au rem : la documentation affiche une taille de référence, et
        // la taille de police de l'ancêtre n'est pas connaissable ici.
        if (unit === 'rem' || unit === 'em') return { value: number * REM_IN_PX, unit: 'px' };
        return null;
    };

    /**
     * Reads a product or quotient.
     *
     * @returns {{value: number, unit: string}|null} The parsed quantity.
     */
    const readProduct = () => {
        let left = readAtom();

        while (left && (tokens[cursor] === '*' || tokens[cursor] === '/')) {
            const operator = tokens[cursor];
            cursor += 1;
            const right = readAtom();
            if (!right) return null;

            // Une longueur ne se multiplie que par un nombre sans unité.
            if (operator === '*' && left.unit && right.unit) return null;
            if (operator === '/' && right.unit) return null;
            if (operator === '/' && right.value === 0) return null;

            left = {
                value: operator === '*' ? left.value * right.value : left.value / right.value,
                unit: left.unit || right.unit,
            };
        }

        return left;
    };

    /**
     * Reads a sum or difference.
     *
     * @returns {{value: number, unit: string}|null} The parsed quantity.
     */
    function readSum() {
        let left = readProduct();

        while (left && (tokens[cursor] === '+' || tokens[cursor] === '-')) {
            const operator = tokens[cursor];
            cursor += 1;
            const right = readProduct();
            if (!right) return null;

            // Addition hétérogène : seule une valeur nulle peut changer d'unité.
            if (left.unit !== right.unit && left.value !== 0 && right.value !== 0) return null;

            left = {
                value: operator === '+' ? left.value + right.value : left.value - right.value,
                unit: left.unit || right.unit,
            };
        }

        return left;
    }

    const result = readSum();
    return result && cursor === tokens.length ? result : null;
};

/**
 * Formats a reduced quantity for display.
 *
 * @param {{value: number, unit: string}|null} quantity - Output of `evaluate`.
 * @returns {string|null} A display string such as `'24px'`, or null.
 */
const formatQuantity = (quantity) => {
    if (!quantity) return null;
    // Trois décimales suffisent et évitent les 15,999999999999998 de l'arithmétique
    // flottante ; `Number()` retire ensuite les zéros de queue.
    const rounded = Number(quantity.value.toFixed(3));
    return `${rounded}${quantity.unit}`;
};

const HSL_TRIPLET = /^-?\d*\.?\d+\s+\d*\.?\d+%\s+\d*\.?\d+%(\s*\/\s*[\d.%]+)?$/;

/**
 * Infers what a token holds, from its fully resolved literal value.
 *
 * The kind is computed here rather than in the page: the parser is the only place that
 * knows the end of the derivation chain.
 *
 * @param {string} name - Token name, used only as a last-resort hint.
 * @param {string|null} literal - The resolved literal, `var()` already followed.
 * @param {{value: number, unit: string}|null} quantity - Its reduced quantity, if any.
 * @returns {string} One of color, length, duration, number, shadow, easing, other.
 */
const inferKind = (name, literal, quantity) => {
    const value = (literal ?? '').trim();

    if (HSL_TRIPLET.test(value)) return 'color';
    if (/^#[0-9a-f]{3,8}$/i.test(value)) return 'color';
    if (/^(hsla?|rgba?|oklch|color)\(/i.test(value)) return 'color';
    if (/cubic-bezier|^(ease|linear|steps)/.test(value)) return 'easing';
    if (/^-?\d*\.?\d+m?s$/.test(value)) return 'duration';
    if (/(inset\s|rgba?\()/.test(value) && /shadow/.test(name)) return 'shadow';
    if (quantity && quantity.unit === 'px') return 'length';
    if (quantity && quantity.unit === '') return 'number';
    if (/^\d*\.?\d+%$/.test(value)) return 'length';

    return 'other';
};

// =================================================================
// 5. ASSEMBLAGE
// =================================================================

/**
 * Checks every token file for conflicts, then writes the global tokens out.
 *
 * @returns {void}
 */
const main = () => {
    if (!fs.existsSync(SRC_DIR)) {
        console.error('build:tokens : src/ est introuvable.');
        process.exit(1);
    }

    // ---------------------------------------------------------------
    // Lecture : fichiers déclarants de chaque token, déclarations globales
    // ---------------------------------------------------------------
    // Nom → fichiers publiés qui le déclarent. Plus d'un fichier = conflit.
    const declaringFiles = new Map();
    // Nom → déclarations de la couche globale, dans l'ordre des sources : c'est cet ordre
    // (xs → 6xl, 50 → 900) que les planches affichent, jamais l'ordre alphabétique.
    const globals = new Map();

    for (const relative of listScss(SRC_DIR)) {
        const file = `src/${relative}`;
        if (!isPublished(file)) continue;
        const global = isGlobal(file);

        for (const declaration of parseFile(file, fs.readFileSync(path.join(SRC_DIR, relative), 'utf8'))) {
            const { name, selector, medias, value } = declaration;

            if (!declaringFiles.has(name)) declaringFiles.set(name, new Set());
            declaringFiles.get(name).add(file);

            if (!global) continue;

            if (!globals.has(name)) {
                globals.set(name, { file, light: null, dark: null, responsive: [], generated: false });
            }
            const entry = globals.get(name);
            if (declaration.generated) entry.generated = true;

            if (medias.length > 0) {
                // Variante d'écran : relevée à part, elle ne remplace jamais la valeur de base.
                const query = medias.map((media) => media.label).join(' et ');
                entry.responsive.push({ query: isDarkSelector(selector) ? `${query} — thème sombre` : query, value });
            } else if (isDarkSelector(selector)) {
                entry.dark = value;
            } else if (isRootSelector(selector)) {
                // Première déclaration gagnante, comme dans la feuille compilée où les
                // sources globales sont importées dans cet ordre.
                if (entry.light === null) entry.light = value;
            } else {
                warn(`${file} : ${name} déclaré sous « ${selector} », hors des formes :root / [data-theme] — ignoré.`);
            }
        }
    }

    // ---------------------------------------------------------------
    // Résolution, dans un thème donné
    // ---------------------------------------------------------------

    /**
     * Reads the value a global token is declared with, for a given theme.
     *
     * The theme matters all the way down a chain, not just at its first step:
     * `--color-text-primary: var(--color-gray-900)` is declared once in the light block,
     * and it is `--color-gray-900` that flips under `[data-theme="dark"]`. Resolving the
     * dark side against the light primitive would report the light colour as the dark
     * one — plausible enough to go unnoticed, and wrong.
     *
     * @param {string} name - Token name.
     * @param {'light'|'dark'} theme - Which side of the cascade to read.
     * @returns {string|null} The declared value, or null for a non-global token.
     */
    const declaredValue = (name, theme) => {
        const entry = globals.get(name);
        if (!entry) return null;
        if (theme === 'dark' && entry.dark !== null) return entry.dark;
        return entry.light;
    };

    /**
     * Follows a value down to its literal, substituting every `var()` on the way.
     *
     * @param {string} value - The value to resolve.
     * @param {number} depth - Current recursion depth.
     * @param {Set<string>} seen - Names already visited, to break reference cycles.
     * @param {'light'|'dark'} theme - Which side of the cascade to follow.
     * @returns {string|null} The literal value, or null when it cannot be resolved.
     */
    const resolveLiteral = (value, depth, seen, theme) => {
        if (depth > MAX_DEPTH) return null;

        const refs = parseVarRefs(value);
        if (refs.length === 0) return value;

        let resolved = value;
        for (const ref of refs) {
            if (seen.has(ref.name)) return null;

            // Repli de `var(--x, y)` : c'est la valeur réellement appliquée tant que le
            // token n'est pas défini.
            const next = declaredValue(ref.name, theme) ?? ref.fallback;
            if (next === null || next === undefined) return null;

            const literal = resolveLiteral(next, depth + 1, new Set([...seen, ref.name]), theme);
            if (literal === null) return null;

            // Remplacement TEXTUEL de l'appel var() complet par sa valeur, pour que le
            // calc() englobant reste évaluable d'un seul tenant.
            const call = new RegExp(`var\\(\\s*${ref.name}\\s*(?:,[^)]*(?:\\([^)]*\\)[^)]*)*)?\\)`);
            resolved = resolved.replace(call, literal);
        }

        return resolved;
    };

    /**
     * Builds the derivation chain of a value: the tokens it goes through, in order.
     *
     * A value holding SEVERAL references stops the chain on one step listing them all,
     * rather than silently following one of them.
     *
     * @param {string} value - Value to walk.
     * @param {'light'|'dark'} theme - Which side of the cascade to follow.
     * @param {Set<string>} seen - Names already visited.
     * @param {number} [depth=0] - Current recursion depth.
     * @returns {Array<Object>} Steps `{ name, value }`, ending before the literal.
     */
    const chainOf = (value, theme, seen, depth = 0) => {
        const refs = parseVarRefs(value);
        if (refs.length === 0 || depth > MAX_DEPTH) return [];
        if (refs.length > 1) return [{ refs: refs.map((ref) => ref.name) }];

        const [ref] = refs;
        if (seen.has(ref.name)) return [{ name: ref.name, cycle: true }];

        const declared = declaredValue(ref.name, theme);
        const next = declared ?? ref.fallback;
        if (next === null || next === undefined) return [{ name: ref.name, unresolved: true }];

        const step = declared === null
            ? { name: ref.name, value: next, fromFallback: true }
            : { name: ref.name, value: next };

        return [step, ...chainOf(next, theme, new Set([...seen, ref.name]), depth + 1)];
    };

    // ---------------------------------------------------------------
    // Émission
    // ---------------------------------------------------------------
    const tokens = {};

    for (const [name, entry] of globals) {
        const base = entry.light ?? entry.dark;
        if (base === null) {
            warn(`${entry.file} : ${name} n'a qu'une variante d'écran, sans valeur de base — ignoré.`);
            continue;
        }

        const darkSource = entry.dark ?? base;
        const light = resolveLiteral(base, 0, new Set([name]), 'light');
        const dark = resolveLiteral(darkSource, 0, new Set([name]), 'dark');
        const quantity = light === null ? null : evaluate(light);
        const chain = chainOf(base, 'light', new Set([name]));
        const darkChain = chainOf(darkSource, 'dark', new Set([name]));

        if (light === null) warn(`${entry.file} : ${name} ne se résout pas jusqu'à une valeur littérale.`);

        // Champs sombres émis seulement quand ils diffèrent : leur absence se lit
        // « identique en thème sombre », et le JSON reste lisible en revue.
        tokens[name] = {
            file: entry.file,
            kind: inferKind(name, light, quantity),
            value: base,
            light,
            ...(quantity && quantity.unit === 'px' ? { px: formatQuantity(quantity) } : {}),
            chain,
            ...(entry.dark !== null && entry.dark !== base ? { darkValue: entry.dark } : {}),
            ...(dark !== light ? { dark } : {}),
            ...(JSON.stringify(darkChain) !== JSON.stringify(chain) ? { darkChain } : {}),
            ...(entry.responsive.length > 0 ? { responsive: entry.responsive } : {}),
            ...(entry.generated ? { generated: true } : {}),
        };
    }

    const conflicts = [...declaringFiles]
        .filter(([, files]) => files.size > 1)
        .map(([name, files]) => ({ name, files: [...files] }))
        .sort((a, b) => a.name.localeCompare(b.name));

    // Pas d'horodatage : ce fichier est commité, un champ variable produirait un diff à
    // chaque exécution du script.
    const payload = { sources: GLOBAL_SOURCES, tokens };

    fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
    fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');

    // ---------------------------------------------------------------
    // Rapport
    // ---------------------------------------------------------------
    for (const message of warnings) console.warn(`build:tokens : ${message}`);

    if (conflicts.length > 0) {
        console.warn(`build:tokens : ${conflicts.length} propriété(s) déclarée(s) dans plusieurs fichiers —`);
        for (const conflict of conflicts) console.warn(`  ${conflict.name} : ${conflict.files.join(', ')}`);
    }

    console.log(
        `build:tokens : ${Object.keys(tokens).length} token(s) globaux → `
        + `${path.relative(PROJECT_ROOT, OUTPUT_PATH).replace(/\\/g, '/')}, `
        + `${conflicts.length} conflit(s) sur ${declaringFiles.size} propriété(s) publiées`,
    );

    // Le compte de conflits est un test de non-régression : il doit rester à zéro. Il ne
    // casse pas pour autant la boucle de développement, seulement `verify`.
    if (STRICT && conflicts.length > 0) process.exit(1);
};

main();
