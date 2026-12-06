import fs from 'node:fs';
import path from 'node:path';

// =================================================================
// ROUTES DE LA DOCUMENTATION — dérivées de docs/content/, jamais figées
// =================================================================
// docsRoutes() relit docs/content/<langue>/**.mdx directement, avec la même dérivation
// de chemin que scripts/build-docs-index.js (fichiers `_*` ignorés, filtre `draft`,
// repli sur la langue de référence).
// Volontairement PAS un import de docs/__docs__.js : ce module est généré et gitignoré,
// régénéré uniquement par `npm run generate` — dépendre de lui ferait courir le risque
// d'un fichier absent ou périmé au moment où Playwright charge ses specs.
//
// LANGUES (D1, D8) : la doc est servie sous /<langue>/…, et CHAQUE langue sert TOUTES les
// pages de la langue de référence — traduites, ou en repli avec un bandeau. Les routes
// sont donc le produit « langues × pages », pas la liste des fichiers.
//
// Les routes du SITE vivent à part, dans e2e/helpers/routes.ts : la documentation et le
// site sont servis par deux serveurs distincts (projets `docs` et `site` de
// playwright.config.ts).

const PROJECT_ROOT = path.join(__dirname, '..', '..', '..');
const CONTENT_DIR = path.join(PROJECT_ROOT, 'docs/content');
const SITE_CONFIG = JSON.parse(
  fs.readFileSync(path.join(PROJECT_ROOT, 'config/site.config.json'), 'utf8'),
) as { site: { locales: string[]; defaultLocale: string } };

/**
 * Recursively lists the .mdx pages under a directory, slash-separated.
 *
 * Les entrées préfixées par `_` (gabarits, `_meta.json`) ne sont pas des pages.
 *
 * @param dir - Directory to walk.
 * @param prefix - Accumulated path relative to the walk root.
 * @returns Paths relative to `dir`, empty when the directory does not exist.
 */
function listMdx(dir: string, prefix = ''): string[] {
  if (!fs.existsSync(dir)) return [];

  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('_')) return [];

    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;

    if (entry.isDirectory()) return listMdx(path.join(dir, entry.name), relative);
    return entry.name.endsWith('.mdx') ? [relative] : [];
  });
}

/** Whether a page's frontmatter marks it `draft: true` (same rule as build-docs-index.js). */
function isDraft(source: string): boolean {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source);
  if (!match) return false;
  return /^draft\s*:\s*true\s*$/m.test(match[1]);
}

/** `index.mdx` → '/', `design-system/tokens.mdx` → '/design-system/tokens'. */
function toPagePath(relative: string): string {
  const withoutExtension = relative.replace(/\.mdx$/, '');
  const withoutIndex = withoutExtension.replace(/(^|\/)index$/, '');

  return withoutIndex === '' ? '/' : `/${withoutIndex}`;
}

/**
 * Published page paths of one language, without the locale prefix.
 *
 * @param locale - Locale code.
 * @returns Page paths ('/' for the overview).
 */
function pagesOf(locale: string): string[] {
  const dir = path.join(CONTENT_DIR, locale);

  return listMdx(dir)
    .filter((relative) => !isDraft(fs.readFileSync(path.join(dir, relative), 'utf8')))
    .map(toPagePath);
}

/** Mounts a page path under a locale: '/' → '/fr', '/x/y' → '/fr/x/y'. */
function localize(page: string, locale: string): string {
  return page === '/' ? `/${locale}` : `/${locale}${page}`;
}

/**
 * Every documentation route, in every language, derived straight from docs/content/.
 *
 * Une langue sert les pages de la langue de référence (repli) plus les siennes.
 * La porte d'entrée `/` n'en fait pas partie : elle redirige (cf. docsEntryRoute).
 *
 * @returns Absolute paths, sorted.
 */
export function docsRoutes(): string[] {
  const { locales, defaultLocale } = SITE_CONFIG.site;
  const reference = pagesOf(defaultLocale);

  return locales
    .flatMap((locale) => {
      const pages = new Set([...reference, ...pagesOf(locale)]);
      return [...pages].map((page) => localize(page, locale));
    })
    .sort();
}

/**
 * The language-negotiating entry point of the documentation.
 *
 * @returns The path of the redirector page.
 */
export function docsEntryRoute(): string {
  return '/';
}
