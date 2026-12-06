// =================================================================
// LOCALE PATH — lecture et remplacement du segment de langue dans une URL
// =================================================================
// L'URL est la SOURCE DE VÉRITÉ de la langue courante — pas un contexte React, pas le
// localStorage. C'est ce qui rend chaque page partageable, indexable, et rendue
// statiquement dans la bonne langue par `generateStaticParams`. Le localStorage ne sert
// qu'à mémoriser un choix pour la prochaine visite ; il ne décide jamais du rendu.
//
// Forme des chemins du site, dans le dépôt template comme après éjection :
//
//   /fr                                   ← accueil, français
//   /en/comptabilite-nationale/france/pib
//    └┬┘
//     └── le segment de langue, TOUJOURS le premier segment du chemin
//
// Un chemin dont le premier segment n'est pas une langue servie (`/`, la porte d'entrée
// qui négocie la langue) n'a pas de langue : ces fonctions le renvoient inchangé.
//
// Les chemins lus ici sont ceux du routeur (`usePathname()`), donc SANS le sous-chemin
// de déploiement (`basePath` de Next) : celui-ci est ajouté par next/link à la sortie.
//
// PIÈGE À NE PAS RÉINTRODUIRE : `trailingSlash` vaut `true` à l'export statique et
// `false` en développement (cf. next.config.ts). Le même chemin s'écrit donc
// '/fr/pib' avec `next dev` et '/fr/pib/' dans l'export. Tout découpage
// doit tolérer les deux — d'où la normalisation systématique en tête de chaque
// fonction, et la restitution de la barre finale à l'identique en sortie.

/**
 * Splits a pathname into its segments, ignoring leading and trailing slashes.
 *
 * @param {string} pathname - Any site-absolute path.
 * @returns {string[]} Non-empty segments.
 */
const toSegments = (pathname) => pathname.split('/').filter(Boolean);

/**
 * Reads the locale segment of a pathname.
 *
 * @param {string} pathname - Site-absolute path, with or without a trailing slash.
 * @param {Object} options - Lookup options.
 * @param {string[]} options.locales - Locale codes the site ships.
 * @returns {string|null} The locale code, or `null` when the first segment is not a
 *   shipped locale — the bare root (`/`, handled by the redirector page) included.
 */
export const readLocaleFromPath = (pathname, { locales }) => {
    if (typeof pathname !== 'string') return null;

    const [candidate] = toSegments(pathname);

    return locales.includes(candidate) ? candidate : null;
};

/**
 * Rewrites a pathname to point at the same page in another locale.
 *
 * This is what a language switcher navigates to: the reader stays on the page they were
 * reading instead of being sent back to the home page.
 *
 * @param {string} pathname - Current site-absolute path.
 * @param {string} nextLocale - Locale code to switch to.
 * @param {Object} options - Rewrite options.
 * @param {string[]} options.locales - Locale codes the site ships.
 * @returns {string} The rewritten path, keeping the trailing slash convention of the
 *   input. A path carrying no locale segment is returned untouched.
 */
export const swapLocaleInPath = (pathname, nextLocale, { locales }) => {
    if (readLocaleFromPath(pathname, { locales }) === null) return pathname;

    const segments = toSegments(pathname);
    segments[0] = nextLocale;

    // La barre finale est restituée telle qu'elle était : la réécrire dans l'autre
    // convention provoquerait une redirection supplémentaire à l'export, et un 404 en
    // développement.
    const hasTrailingSlash = pathname.endsWith('/') && pathname !== '/';

    return `/${segments.join('/')}${hasTrailingSlash ? '/' : ''}`;
};

/**
 * Builds the path of the home page in a given locale.
 *
 * @param {string} locale - Locale code.
 * @returns {string} e.g. '/en'.
 */
export const localeHomePath = (locale) => `/${locale}`;

/**
 * Mounts a manifest path under a locale.
 *
 * Les contenus rédigés (config/content/home.json, pages de type `content`) écrivent leurs
 * liens internes comme les chemins du manifeste, SANS langue : `/comptabilite-nationale`.
 * Cette fonction leur ajoute le segment de langue de la page qui les affiche — le même
 * préfixe que celui qu'applique resolveNavigationTree à l'arbre. Un lien ne peut donc pas
 * mener vers la mauvaise langue.
 *
 * @param {string} link - Manifest path ('/' for the home node), or any other href.
 * @param {string} locale - Locale code.
 * @returns {string} The localized path. External URLs, protocol-relative URLs, anchors
 *   and relative links are returned untouched.
 */
export const localizePath = (link, locale) => {
  if (typeof link !== 'string' || !link.startsWith('/') || link.startsWith('//')) return link;

  return link === '/' ? localeHomePath(locale) : `${localeHomePath(locale)}${link}`;
};
