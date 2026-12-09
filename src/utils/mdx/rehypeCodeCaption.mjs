// =================================================================
// REHYPE — légende d'un bloc de code MDX
// =================================================================
// Une clôture ```js title="src/lib/api/client.js" porte sa méta-chaîne dans
// `code.data.meta` (remark-rehype) ; MDX ne la transmet pas au composant. Ce greffon la
// lit et pose `data-caption` sur le <code>, que `MdxPre` (src/mdx-components.jsx) passe à
// <DocsCodeBlock> comme légende.
//
// Fichier .mjs sans aucun import : Next le charge hors bundler, par son chemin, dans la
// liste des greffons rehype (next.config.ts).

// Extrait la valeur de title="…" ou title='…' d'une méta-chaîne.
const TITLE = /(?:^|\s)title=(?:"([^"]*)"|'([^']*)')/;

/**
 * Extracts the caption of a code fence from its meta string.
 *
 * @param {string} [meta] - Meta string after the language, e.g. `title="a.js"`.
 * @returns {(string|null)} The caption, or `null` when the fence has none.
 */
export const captionFromMeta = (meta) => {
    const match = TITLE.exec(meta ?? '');
    return match ? (match[1] ?? match[2]) : null;
};

// Parcours récursif : les blocs ``` sont des <pre><code> à n'importe quelle profondeur
// (dans un <Step>, par exemple).
const walk = (node) => {
    if (node.type === 'element' && node.tagName === 'code') {
        const caption = captionFromMeta(node.data?.meta);
        if (caption) node.properties = { ...node.properties, 'data-caption': caption };
    }
    node.children?.forEach(walk);
};

/**
 * Rehype plugin turning `title="…"` on a code fence into a `data-caption` property.
 *
 * @returns {Function} The tree transformer.
 */
const rehypeCodeCaption = () => walk;

export default rehypeCodeCaption;
