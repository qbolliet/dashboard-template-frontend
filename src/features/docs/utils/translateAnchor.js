// =================================================================
// ANCRE TRADUITE — la même section d'une page, dans une autre langue
// =================================================================
// Les slugs de page sont identiques dans toutes les langues, mais pas les ancres : elles
// dérivent des titres, qui se traduisent (#apercu / #preview). Une traduction garde la
// structure de son original (mêmes sections, dans le même ordre, cf.
// scripts/build-docs-index.js) : la n-ième section d'une page est donc la n-ième de sa
// traduction. Une page servie en repli porte les titres de la langue de référence, et
// l'appariement reste juste.

/**
 * Finds the anchor of the same section in the translation of a page.
 *
 * @param {string} hash - Current anchor, with or without its leading `#`.
 * @param {Array<{id: string}>} fromHeadings - Headings of the page in the current language.
 * @param {Array<{id: string}>} toHeadings - Headings of the page in the target language.
 * @returns {string} The target anchor with its `#`, or `''` when no section matches.
 */
export const translateAnchor = (hash, fromHeadings = [], toHeadings = []) => {
    const id = decodeURIComponent(String(hash ?? '').replace(/^#/, ''));
    if (id === '') return '';

    // Une ancre qui existe déjà dans la langue cible (identifiant non traduit, comme
    // `#api`) est gardée telle quelle.
    if (toHeadings.some((heading) => heading.id === id)) return `#${id}`;

    const index = fromHeadings.findIndex((heading) => heading.id === id);
    const target = index === -1 ? undefined : toHeadings[index];

    // Ancre inconnue ou section sans pendant : la page s'ouvre en haut plutôt que sur
    // une ancre morte.
    return target ? `#${target.id}` : '';
};
