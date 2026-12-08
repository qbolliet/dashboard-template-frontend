// Importation des modules
import globalTokens from '@docs/__tokens-global__.json';

// =================================================================
// TOKENS GLOBAUX — lecture de docs/__tokens-global__.json
// =================================================================
// Le JSON est produit par scripts/build-tokens-doc.js depuis src/styles/globals/
// (primitives, tokens sémantiques, typography.scss). Les planches de la section Design
// system (components/foundations/) l'importent : ce sont des Server Components, le
// fichier est donc lu à la génération de la page et ne part dans aucun bundle.
//
// Les fonctions ci-dessous ne font que SÉLECTIONNER et FORMATER : aucune valeur n'est
// écrite ici, toutes viennent du JSON.

/**
 * Lists the global tokens whose name matches one of the given patterns, in source order.
 *
 * A pattern ending with `-` is a prefix (`'--spacing-'`); any other pattern is matched
 * as a prefix too, which makes an exact name (`'--color-white'`) select just that token.
 *
 * @param {(string|string[])} patterns - Name prefixes or exact names.
 * @param {Object} [options] - Filters.
 * @param {string} [options.file] - Keep only tokens declared in a file starting with it.
 * @param {string} [options.kind] - Keep only tokens of this kind (`'color'`, `'length'`…).
 * @returns {Array<Object>} Token records, each with its `name`.
 */
export const selectTokens = (patterns, { file, kind } = {}) => {
    const list = Array.isArray(patterns) ? patterns : [patterns];

    return Object.entries(globalTokens.tokens)
        .filter(([name, token]) => list.some((pattern) => name.startsWith(pattern))
            && (!file || token.file.startsWith(file))
            && (!kind || token.kind === kind))
        .map(([name, token]) => ({ name, ...token }));
};

/**
 * Short display name of a token: what remains after the pattern that selected it.
 *
 * @param {string} name - Full token name, e.g. `'--font-size-xs'`.
 * @param {(string|string[])} patterns - The patterns used to select it.
 * @returns {string} The short name, e.g. `'xs'`; for an exact-name pattern, the name
 *   without its `--` and `color-` prefixes (`'white'`).
 */
export const shortName = (name, patterns) => {
    const list = Array.isArray(patterns) ? patterns : [patterns];
    // Le motif le plus long l'emporte : '--color-primary-' plutôt que '--color-'.
    const prefix = list
        .filter((pattern) => name.startsWith(pattern))
        .sort((a, b) => b.length - a.length)[0] ?? '';
    const rest = name.slice(prefix.length);

    return rest || name.replace(/^--(color-)?/, '');
};

/**
 * Files the given tokens are declared in, without duplicates.
 *
 * @param {Array<Object>} tokens - Token records from `selectTokens`.
 * @returns {string[]} Project-relative paths.
 */
export const sourceFiles = (tokens) => [...new Set(tokens.map((token) => token.file))];

/**
 * Formats a length token as written, with its pixel value when the two differ.
 *
 * @param {Object} token - Token record.
 * @returns {string} E.g. `'0.75rem · 12px'`, `'999px'`, `'50%'`.
 */
export const formatLength = (token) => (
    token.px && token.px !== token.light ? `${token.light} · ${token.px}` : token.light
);

/**
 * Name of the token a value points to, or the value itself when it is a literal.
 *
 * @param {(string|undefined)} value - A declared value, e.g. `'var(--color-gray-900)'`.
 * @returns {(string|undefined)} E.g. `'--color-gray-900'`.
 */
export const referenceOf = (value) => {
    if (value === undefined) return undefined;
    const match = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value.trim());
    return match ? match[1] : value;
};

/**
 * Converts a duration literal to milliseconds.
 *
 * @param {string} value - E.g. `'0.15s'` or `'200ms'`.
 * @returns {(number|null)} The duration in ms, or null when unparsable.
 */
export const toMilliseconds = (value) => {
    const match = /^(\d*\.?\d+)(m?s)$/.exec(value.trim());
    if (!match) return null;
    // Arrondi : 0.15 * 1000 vaut 150.00000000000003 en virgule flottante.
    return Math.round(Number(match[1]) * (match[2] === 's' ? 1000 : 1));
};

/**
 * Reads the four control points of a `cubic-bezier()` literal.
 *
 * @param {string} value - E.g. `'cubic-bezier(0.37, 0, 0.63, 1)'`.
 * @returns {(number[]|null)} `[x1, y1, x2, y2]`, or null for another easing.
 */
export const bezierPoints = (value) => {
    const match = /^cubic-bezier\(([^)]+)\)$/.exec(value.trim());
    if (!match) return null;
    const points = match[1].split(',').map(Number);
    return points.length === 4 && points.every(Number.isFinite) ? points : null;
};

/**
 * Relative luminance (WCAG) of an HSL triplet.
 *
 * @param {string} triplet - E.g. `'212 33% 89%'`.
 * @returns {(number|null)} Luminance in [0, 1], or null when unparsable.
 */
const luminanceOf = (triplet) => {
    const match = /^(-?\d*\.?\d+)\s+(\d*\.?\d+)%\s+(\d*\.?\d+)%/.exec(triplet.trim());
    if (!match) return null;

    const hue = Number(match[1]);
    const saturation = Number(match[2]) / 100;
    const lightness = Number(match[3]) / 100;

    // Conversion HSL → RGB (formule de la spécification CSS Color 4).
    const channel = (n) => {
        const k = (n + hue / 30) % 12;
        const a = saturation * Math.min(lightness, 1 - lightness);
        return lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
    // Linéarisation sRGB, puis pondération de la luminance relative.
    const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

    return 0.2126 * linear(channel(0)) + 0.7152 * linear(channel(8)) + 0.0722 * linear(channel(4));
};

/**
 * Picks the ink (text colour) that contrasts best with a swatch.
 *
 * Compared on WCAG luminance rather than on the HSL lightness alone: a saturated green
 * at 47 % lightness is bright, and white text on it would fall near 2:1.
 *
 * @param {string} triplet - HSL triplet of the swatch.
 * @returns {('dark'|'light')} `'dark'` for black ink, `'light'` for white ink.
 */
export const inkFor = (triplet) => {
    const luminance = luminanceOf(triplet);
    if (luminance === null) return 'dark';
    // Contraste avec le noir (0) et avec le blanc (1) : le plus grand l'emporte.
    return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05) ? 'dark' : 'light';
};
