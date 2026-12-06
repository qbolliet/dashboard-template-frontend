import siteConfig from '../../config/site.config.json';
import { resolveNavigationTree } from '../../src/utils/navigation/resolveNavigationTree';
import { flattenNavigation } from '../../src/utils/navigation/flattenNavigation';

// =================================================================
// ROUTES DU SITE — dérivées du manifeste, jamais figées
// =================================================================
// Les specs du projet `site` (e2e/site/) doivent couvrir toute route générée depuis
// config/site.config.json, sans qu'une liste écrite à la main puisse diverger du site
// réel. On réutilise donc tels quels les mêmes resolveNavigationTree/flattenNavigation
// que src/app/(site)/[locale]/[[...slug]]/page.site.jsx : un nœud ajouté au manifeste
// apparaît ici sans toucher aux tests.
//
// siteRoutes() fait le PRODUIT CARTÉSIEN des langues et des nœuds, comme le
// generateStaticParams de la route. Conséquence voulue : ajouter une langue à
// `site.locales` double la couverture du test de fumée sans qu'une ligne ne bouge.
//
// Aucune fonction ici ne connaît l'arbre de démonstration : les specs du site restent
// vraies sur n'importe quel manifeste, y compris le manifeste minimal qu'écrit
// `npm run eject`. Les routes de la documentation, quand le dépôt la conserve, vivent à
// part, dans e2e/docs/helpers/routes.ts.

/** Locale codes the site ships, read from the manifest like the application does. */
export const locales: string[] = siteConfig.site.locales;

/** Navigation nodes of the manifest, resolved under `/<locale>`. */
function nodesFor(locale: string) {
  return flattenNavigation(resolveNavigationTree(siteConfig.navigation.tree, `/${locale}`));
}

/**
 * Every route generated from config/site.config.json, in every shipped language — the
 * exact same cross-product the real catch-all route runs at build time.
 *
 * @returns Absolute paths, /<locale>-prefixed, each locale root included.
 */
export function siteRoutes(): string[] {
  return locales.flatMap((locale) => nodesFor(locale).map((node) => node.path));
}

/**
 * The language-negotiating entry point, which belongs to no locale.
 *
 * Kept apart from `siteRoutes()`: it renders no content of its own and redirects on the
 * client, so only the smoke test visits it.
 *
 * @returns The bare root path.
 */
export function siteEntryRoute(): string {
  return '/';
}

/**
 * A representative page path of the manifest, locale prefix stripped.
 *
 * Le test du sélecteur de langue vérifie que le chemin courant est CONSERVÉ d'une langue
 * à l'autre : il lui faut donc une page qui ne soit pas la racine de la langue, mais peu
 * importe laquelle. La déduire du manifeste plutôt que l'écrire en dur évite qu'un
 * renommage de nœud casse un test qui ne parle pas de ce nœud.
 *
 * @returns The deepest non-root path, e.g. '/comptabilite-nationale/france/pib'.
 */
export function sampleSitePath(): string {
  const prefix = `/${locales[0]}`;
  const deepest = nodesFor(locales[0])
    .map((node) => node.path)
    .filter((route) => route.startsWith(`${prefix}/`))
    .sort((a, b) => b.split('/').length - a.split('/').length)[0];

  if (!deepest) throw new Error('config/site.config.json ne contient aucune page hors racine');

  return deepest.slice(prefix.length);
}

/**
 * The first page of a given type, in a given language, if the manifest declares one.
 *
 * @param type - Page type, e.g. 'indicator'.
 * @param locale - Locale code.
 * @returns The absolute path, or `undefined` when no node has that type.
 */
export function firstRouteOfType(type: string, locale: string): string | undefined {
  return nodesFor(locale).find((node) => node.type === type)?.path;
}
