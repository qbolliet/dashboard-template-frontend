#!/usr/bin/env node

// =================================================================
// INDEX DE DOCUMENTATION — docs/content/<langue>/**.mdx → deux modules générés
// =================================================================
// Balaye les pages MDX de chaque langue servie, lit leur frontmatter, leurs titres et
// leurs liens, et émet :
//
//   docs/__docs__.js        DONNÉES SEULES, par langue : sections de la sidebar
//                           (DOCS_SECTIONS), métadonnées par page (DOCS_PAGES) et liste
//                           des couples { locale, path } (DOCS_PATHS). Aucun import de
//                           .mdx : c'est ce qui permet aux composants CLIENTS du chrome
//                           (sidebar, fil d'Ariane, sommaire, pagination) de l'importer
//                           sans tirer tout le contenu dans le bundle navigateur.
//
//   docs/__docs-pages__.js  Correspondance langue → chemin → CHARGEUR de module, chaque
//                           import() avec un chemin LITTÉRAL. Un import à chemin variable
//                           ne serait pas analysable par Turbopack et forcerait le bundle
//                           du dossier entier.
//
// ARBORESCENCE ATTENDUE (cf. DOCS_REFONTE_ARCHITECTURE.md §3.1) :
//
//   docs/content/<langue>/index.mdx               la Présentation, hors section
//   docs/content/<langue>/<section>/_meta.json    { "title", "order" } de la section
//   docs/content/<langue>/<section>/<page>.mdx    une page
//
// Les langues et la langue de RÉFÉRENCE (la langue par défaut) viennent de
// config/site.config.json, comme pour le site. La référence fixe la structure : sections,
// pages et ordre. Une autre langue ne fournit que le texte ; une page qui lui manque est
// servie depuis le fichier de référence avec `fallback: true`, et la page affiche alors un
// bandeau « pas encore traduit » (D8). Les chemins sont donc identiques dans toutes les
// langues, et le sélecteur de langue n'a qu'à changer le préfixe.
//
// CONTRÔLES :
//   • erreurs, toujours : `index.mdx` dans une section (une section n'est pas une page),
//     sous-dossier de section, page sans titre, page traduite sans original, chemin en
//     double, section de référence sans _meta.json ;
//   • avertissements, ou erreurs avec `--strict` : pages servies en repli, liens internes
//     morts (page inexistante ou ancre h2/h3 absente).
// Les fichiers et dossiers préfixés `_` (gabarits commentés) sont ignorés, `_meta.json`
// excepté.
//
// Les fonctions qui raisonnent sur le contenu sont dans scripts/lib/docsIndex.js, testées
// à part ; ce fichier ne fait que lire le disque et écrire les modules.
//
// Même famille que scripts/build-search-index.js et scripts/build-registry.js : script
// CommonJS sans dépendance, câblé dans `generate` (donc `dev:docs` et `build:docs`) et
// `verify`.
//
// LIMITE DE BOUCLE DE DEV À CONNAÎTRE : ajouter, renommer ou supprimer un .mdx, ou éditer
// son frontmatter, demande de relancer `npm run build:docs-index` — le module régénéré est
// rechargé à chaud. Éditer la PROSE d'un fichier existant recharge à chaud normalement.

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { parsePage, buildLocaleIndex, checkLinks } = require('./lib/docsIndex');
// Même source que scripts/build-registry.js : la ligne d'installation des pages de
// composant pointe sur le registry que ce même `generate` vient d'émettre.
const { REGISTRY_BASE_URL } = require('./lib/registryBaseUrl');

const PROJECT_ROOT = path.join(__dirname, '..');
const CONTENT_DIR = path.join(PROJECT_ROOT, 'docs/content');
const SITE_CONFIG = path.join(PROJECT_ROOT, 'config/site.config.json');
const INDEX_PATH = path.join(PROJECT_ROOT, 'docs/__docs__.js');
const MODULES_PATH = path.join(PROJECT_ROOT, 'docs/__docs-pages__.js');

const STRICT = process.argv.includes('--strict');

// `import()` exige une URL file:// sous Windows (un chemin `C:\...` brut lève
// ERR_UNSUPPORTED_ESM_URL_SCHEME) — même contournement que build-search-index.js.
const importEsm = (filePath) => import(pathToFileURL(filePath).href);

const errors = [];
const warnings = [];

/**
 * Recursively lists the .mdx files of a locale folder, skipping `_`-prefixed entries.
 *
 * @param {string} dir - Directory to walk.
 * @param {string} [prefix=''] - Accumulated path relative to the walk root.
 * @returns {string[]} Slash-separated paths relative to the walk root.
 */
function listMdx(dir, prefix = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('_')) return [];

    // Séparateur normalisé sur '/' dès la construction : tout le reste du script
    // raisonne en chemins d'URL, pas en chemins de fichiers Windows.
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;

    if (entry.isDirectory()) return listMdx(path.join(dir, entry.name), relative);
    return entry.name.endsWith('.mdx') ? [relative] : [];
  });
}

/**
 * Reads the `_meta.json` of every section folder of a locale.
 *
 * @param {string} localeDir - Absolute path of `docs/content/<locale>`.
 * @param {string} locale - Locale code, for messages.
 * @returns {Object<string, {title: string, order: number}>} Section metadata by slug.
 */
function readMetas(localeDir, locale) {
  const metas = {};

  for (const entry of fs.readdirSync(localeDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue;

    const file = path.join(localeDir, entry.name, '_meta.json');
    if (!fs.existsSync(file)) continue;

    try {
      const meta = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (typeof meta.title !== 'string' || meta.title.trim() === '') {
        errors.push(`docs/content/${locale}/${entry.name}/_meta.json : champ « title » manquant.`);
        continue;
      }
      metas[entry.name] = { title: meta.title, order: Number.isFinite(meta.order) ? meta.order : undefined };
    } catch (err) {
      errors.push(`docs/content/${locale}/${entry.name}/_meta.json illisible : ${err.message}`);
    }
  }

  return metas;
}

/**
 * Parses every page of a locale folder.
 *
 * @param {string} locale - Locale code.
 * @param {Object} helpers - `{ slugify, isDocsLink }`.
 * @returns {Map<string, Object>} Parsed pages by path, each with its `file` (relative to
 *   docs/content).
 */
function readLocale(locale, helpers) {
  const localeDir = path.join(CONTENT_DIR, locale);
  const pages = new Map();
  if (!fs.existsSync(localeDir)) return pages;

  for (const relative of listMdx(localeDir)) {
    const file = `${locale}/${relative}`;
    const parsed = parsePage({ relative, source: fs.readFileSync(path.join(localeDir, relative), 'utf8') }, helpers);

    if (parsed.error) {
      errors.push(`docs/content/${file} : ${parsed.error}.`);
      continue;
    }
    if (pages.has(parsed.path)) {
      errors.push(`docs/content/${file} et docs/content/${pages.get(parsed.path).file} produisent le même chemin « ${parsed.path} ».`);
      continue;
    }

    pages.set(parsed.path, { ...parsed, file });
  }

  return pages;
}

/**
 * Serialises a value as a JS literal for the generated modules.
 *
 * @param {*} value - Any JSON-serialisable value.
 * @returns {string} Its literal form.
 */
const literal = (value) => JSON.stringify(value);

async function main() {
  if (!fs.existsSync(CONTENT_DIR)) {
    console.error(`build:docs-index : ${path.relative(PROJECT_ROOT, CONTENT_DIR)} est introuvable.`);
    process.exit(1);
  }

  const { slugify } = await importEsm(path.join(PROJECT_ROOT, 'src/utils/format/slugify.js'));
  const { isDocsLink, splitDocsLink } = await importEsm(path.join(PROJECT_ROOT, 'src/features/docs/utils/docsLinks.js'));

  const { site } = JSON.parse(fs.readFileSync(SITE_CONFIG, 'utf8'));
  const locales = site.locales;
  const referenceLocale = site.defaultLocale;

  // ---------------------------------------------------------------
  // 1. Lecture
  // ---------------------------------------------------------------
  for (const entry of fs.readdirSync(CONTENT_DIR, { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.name.startsWith('_') && !locales.includes(entry.name)) {
      warnings.push(`docs/content/${entry.name}/ ne correspond à aucune langue de site.locales : ignoré.`);
    }
  }

  if (!fs.existsSync(path.join(CONTENT_DIR, referenceLocale))) {
    console.error(`build:docs-index : docs/content/${referenceLocale}/ (langue de référence) est introuvable.`);
    process.exit(1);
  }

  const helpers = { slugify, isDocsLink };
  const pagesByLocale = Object.fromEntries(locales.map((locale) => [locale, readLocale(locale, helpers)]));
  const metasByLocale = Object.fromEntries(
    locales.map((locale) => {
      const dir = path.join(CONTENT_DIR, locale);
      return [locale, fs.existsSync(dir) ? readMetas(dir, locale) : {}];
    }),
  );

  const referencePages = pagesByLocale[referenceLocale];
  const referenceMetas = metasByLocale[referenceLocale];

  if (!referencePages.has('/')) errors.push(`docs/content/${referenceLocale}/index.mdx (la Présentation) est introuvable.`);

  for (const page of referencePages.values()) {
    if (page.section && !referenceMetas[page.section]) {
      errors.push(`docs/content/${referenceLocale}/${page.section}/_meta.json est introuvable (section de ${page.file}).`);
    }
  }

  for (const locale of locales) {
    if (locale === referenceLocale) continue;
    if (!fs.existsSync(path.join(CONTENT_DIR, locale))) {
      warnings.push(`docs/content/${locale}/ est introuvable : toute la doc ${locale} est servie en ${referenceLocale}.`);
    }
    for (const page of pagesByLocale[locale].values()) {
      if (!referencePages.has(page.path)) {
        errors.push(`docs/content/${page.file} n'a pas d'original en ${referenceLocale} (docs/content/${referenceLocale}${page.path}.mdx) : la langue de référence fixe la structure.`);
      }
    }
  }

  if (errors.length > 0) {
    for (const message of errors) console.error(`build:docs-index : ${message}`);
    process.exit(1);
  }

  // ---------------------------------------------------------------
  // 2. Index par langue
  // ---------------------------------------------------------------
  const indexes = {};
  const deadLinks = [];
  const fallbacks = [];

  for (const locale of locales) {
    const index = buildLocaleIndex({
      locale,
      referenceLocale,
      pages: pagesByLocale[locale],
      referencePages,
      metas: metasByLocale[locale],
      referenceMetas,
      collator: locale,
    });

    indexes[locale] = index;
    warnings.push(...index.warnings);
    fallbacks.push(...index.missing.map((pagePath) => `${locale}${pagePath === '/' ? '' : pagePath}`));

    // Le fichier RÉELLEMENT servi pour chaque chemin de cette langue, traduit ou non.
    const sources = index.reading.map((pagePath) => {
      const own = pagesByLocale[locale].get(pagePath);
      const page = own && !own.draft ? own : referencePages.get(pagePath);
      return { file: page.file, links: page.links };
    });

    for (const link of checkLinks(index.entries, sources, splitDocsLink)) {
      deadLinks.push(`[${locale}] docs/content/${link.file} → ${link.href} : ${link.reason}`);
    }
  }

  // ---------------------------------------------------------------
  // 3. Rapport
  // ---------------------------------------------------------------
  // Liens morts dédoublonnés : une page de repli est contrôlée dans chaque langue qui la
  // sert, et le même lien mort y apparaîtrait autant de fois.
  const uniqueDead = [...new Set(deadLinks)];

  for (const message of warnings) console.warn(`build:docs-index : ${message}`);

  if (fallbacks.length > 0) {
    console.warn(`build:docs-index : ${fallbacks.length} page(s) servie(s) en repli (${referenceLocale}) : ${fallbacks.join(', ')}`);
  }
  for (const message of uniqueDead) console.warn(`build:docs-index : lien mort ${message}`);

  if (STRICT && (fallbacks.length > 0 || uniqueDead.length > 0)) {
    console.error('build:docs-index : échec en mode --strict (pages non traduites ou liens morts ci-dessus).');
    process.exit(1);
  }

  // ---------------------------------------------------------------
  // 4. Émission
  // ---------------------------------------------------------------
  const sections = Object.fromEntries(locales.map((locale) => [locale, indexes[locale].sections]));
  const pages = Object.fromEntries(locales.map((locale) => [locale, indexes[locale].entries]));
  const paths = locales.flatMap((locale) => indexes[locale].reading.map((pagePath) => ({ locale, path: pagePath })));

  const indexModule = `// Généré par scripts/build-docs-index.js — NE PAS ÉDITER À LA MAIN.
//
// DONNÉES SEULES : ce module n'importe aucun .mdx, et c'est délibéré. Les composants
// clients du chrome de documentation (sidebar, fil d'Ariane, sommaire, pagination)
// l'importent pour se situer ; s'il tirait le contenu, tout le corpus MDX partirait
// dans le bundle navigateur.
//
// Les chemins sont SANS préfixe de langue ('/components/stat-card') : le chrome y ajoute
// /<langue> au rendu.
//
// Source : docs/content/<langue>/**.mdx (frontmatter, titres h2/h3) et _meta.json.

/** Sections de la sidebar, par langue, dans l'ordre d'affichage. */
export const DOCS_SECTIONS = ${literal(sections)};

/** Métadonnées par langue puis par chemin : section, sommaire, précédent/suivant, repli. */
export const DOCS_PAGES = ${literal(pages)};

/** Tous les couples { locale, path }, dans l'ordre de lecture. */
export const DOCS_PATHS = ${literal(paths)};

/**
 * URL de base du registry (scripts/lib/registryBaseUrl.js), pour la ligne d'installation
 * des pages qui déclarent \`registryItem\`.
 */
export const REGISTRY_BASE_URL = ${literal(REGISTRY_BASE_URL)};
`;

  const loaderBlocks = locales
    .map((locale) => {
      const lines = indexes[locale].reading
        .map((pagePath) => `    ${literal(pagePath)}: () => import(${literal(`./content/${indexes[locale].loaders[pagePath]}`)}),`)
        .join('\n');
      return `  ${literal(locale)}: {\n${lines}\n  },`;
    })
    .join('\n');

  const modulesModule = `// Généré par scripts/build-docs-index.js — NE PAS ÉDITER À LA MAIN.
//
// Correspondance langue → chemin → CHARGEUR du module MDX. Chaque import() porte un
// chemin LITTÉRAL, une ligne par page : un import à chemin variable ne serait pas
// analysable statiquement par Turbopack, qui se rabattrait sur un bundle du dossier
// entier. Une page de repli charge le fichier de la langue de référence.
//
// Consommé par src/app/(docs)/[locale]/[[...slug]]/page.docs.jsx, un Server Component
// async qui se contente d'attendre le chargeur — ni React.lazy, ni next/dynamic, ni
// Suspense : le MDX n'atteint jamais une frontière client.

export const DOCS_MODULES = {
${loaderBlocks}
};
`;

  fs.mkdirSync(path.dirname(INDEX_PATH), { recursive: true });
  fs.writeFileSync(INDEX_PATH, indexModule, 'utf8');
  fs.writeFileSync(MODULES_PATH, modulesModule, 'utf8');

  const summary = locales
    .map((locale) => `${locale} : ${indexes[locale].reading.length} page(s), ${indexes[locale].sections.length} section(s)`)
    .join(' ; ');
  console.log(`build:docs-index : ${summary} → docs/__docs__.js + docs/__docs-pages__.js`);
}

main().catch((err) => {
  console.error('build:docs-index : échec —', err.message);
  process.exit(1);
});
