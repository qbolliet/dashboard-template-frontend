// =================================================================
// CHEMIN DE DOCUMENTATION — de l'URL courante à la clé de l'index généré
// =================================================================
// L'index (docs/__docs__.js) range les pages par langue puis par chemin SANS langue :
// DOCS_PAGES.fr['/components/stat-card']. Le chrome lit `usePathname()`, qui renvoie
// '/fr/components/stat-card' — voire '/fr/components/stat-card/' sous l'export statique
// (`trailingSlash: true`). Cette fonction fait le pont, en un seul endroit.

/**
 * Converts the current pathname into the locale-less path the index is keyed by.
 *
 * @param {string} pathname - Pathname from `usePathname()`, base path already removed.
 * @param {string} locale - Current documentation locale.
 * @returns {string} The page path, e.g. '/components/stat-card', or '/' at the locale root.
 */
export const docsPathOf = (pathname, locale) => {
    const prefix = `/${locale}`;
    const withoutLocale = pathname === prefix || pathname.startsWith(`${prefix}/`)
        ? pathname.slice(prefix.length)
        : pathname;
    const trimmed = withoutLocale.replace(/\/+$/, '');

    return trimmed === '' ? '/' : trimmed;
};
