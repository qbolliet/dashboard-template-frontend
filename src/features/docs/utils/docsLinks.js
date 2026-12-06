// =================================================================
// LIENS DE DOCUMENTATION — quel href désigne une page de la doc
// =================================================================
// Les auteurs écrivent les liens internes SANS langue (`/components/stat-card`) : c'est le
// rendu qui leur ajoute `/<langue>` (src/mdx-components.jsx, `mdxComponentsFor`), et c'est
// scripts/build-docs-index.js qui vérifie au build qu'ils mènent à une page existante.
// Les deux doivent s'accorder sur CE QU'EST un lien de doc, d'où ce prédicat unique,
// importé des deux côtés — le script le charge par `import()` comme `slugify`.
//
// Règle : un chemin absolu à la racine du site (`/…`), qui n'est ni une URL sans protocole
// (`//hote/…`) ni un fichier statique de `public/` (`/logo.svg`, `/r/stat-card.json`) —
// une page de doc n'a jamais d'extension. Tout le reste (URL externes, ancres `#…`,
// chemins relatifs) est laissé tel quel.

/**
 * Tells whether an href points at a documentation page.
 *
 * @param {*} href - Raw href, as written in the MDX source.
 * @returns {boolean} True for a root-relative, extension-less path such as
 *   `/components/stat-card` or `/design-system/customization#niveau-a`.
 */
export const isDocsLink = (href) => {
    if (typeof href !== 'string' || !href.startsWith('/') || href.startsWith('//')) return false;

    // L'extension se lit sur le seul chemin : `#ancre.avec.points` ne doit pas compter.
    const [pathPart] = href.split(/[?#]/);
    const lastSegment = pathPart.split('/').pop();

    return !/\.[A-Za-z0-9]+$/.test(lastSegment);
};

/**
 * Splits a documentation href into its page path and its anchor.
 *
 * @param {string} href - A link accepted by `isDocsLink`.
 * @returns {{path: string, hash: string}} The page path without trailing slash ('/' for
 *   the home page) and the anchor id, without its `#` (empty when absent).
 */
export const splitDocsLink = (href) => {
    const [beforeHash, hash = ''] = href.split('#');
    const [pathPart] = beforeHash.split('?');
    const trimmed = pathPart.length > 1 ? pathPart.replace(/\/+$/, '') : pathPart;

    return { path: trimmed === '' ? '/' : trimmed, hash };
};
