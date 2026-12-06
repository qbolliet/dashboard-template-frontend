import fs from 'node:fs';
import path from 'node:path';

// =================================================================
// ROUTES DE LA DOCUMENTATION — dérivées de docs/content/, jamais figées
// =================================================================
// docsRoutes() relit docs/content/**.mdx directement, avec la même dérivation de chemin
// que scripts/build-docs-index.js (listMdx + toPagePath + filtre `draft`).
// Volontairement PAS un import de docs/__docs__.js : ce module est généré et gitignoré,
// régénéré uniquement par `npm run generate` — dépendre de lui ferait courir le risque
// d'un fichier absent ou périmé au moment où Playwright charge ses specs.
//
// Les routes du SITE vivent à part, dans e2e/helpers/routes.ts : la documentation et le
// site sont servis par deux serveurs distincts (projets `docs` et `site` de
// playwright.config.ts).

const PROJECT_ROOT = path.join(__dirname, '..', '..', '..');
const CONTENT_DIR = path.join(PROJECT_ROOT, 'docs/content');

/**
 * Recursively lists every .mdx file under a directory, slash-separated.
 *
 * @param dir - Directory to walk.
 * @param prefix - Accumulated path relative to the walk root.
 * @returns Paths relative to `dir`.
 */
function listMdx(dir: string, prefix = ''): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  return entries.flatMap((entry) => {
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

/** `index.mdx` → '/', `fondations/tokens.mdx` → '/fondations/tokens'. */
function toPagePath(relative: string): string {
  const withoutExtension = relative.replace(/\.mdx$/, '');
  const withoutIndex = withoutExtension.replace(/(^|\/)index$/, '');

  return withoutIndex === '' ? '/' : `/${withoutIndex}`;
}

/**
 * Every documentation route, derived straight from docs/content/**.mdx.
 *
 * @returns Absolute paths, sorted, root included.
 */
export function docsRoutes(): string[] {
  return listMdx(CONTENT_DIR)
    .filter((relative) => !isDraft(fs.readFileSync(path.join(CONTENT_DIR, relative), 'utf8')))
    .map(toPagePath)
    .sort();
}
