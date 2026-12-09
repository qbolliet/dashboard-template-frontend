// =================================================================
// INDEX DE DOCUMENTATION — fonctions pures de scripts/build-docs-index.js
// =================================================================
// Tout ce qui RAISONNE sur le contenu de la doc vit ici, sans accès au disque ni
// dépendance : lecture du frontmatter, dérivation des chemins, titres, liens, construction
// de l'index d'une langue avec repli sur la langue de référence, et contrôle des liens.
// Le script, lui, ne fait que lire les fichiers, appeler ces fonctions et écrire les
// modules générés. Cette séparation est ce qui rend ces règles testables
// (scripts/lib/docsIndex.test.js) sans monter d'arborescence temporaire.
//
// CommonJS, comme les autres scripts du dépôt : `slugify` et `isDocsLink` (modules ESM de
// src/) sont INJECTÉS en paramètre par l'appelant plutôt qu'importés ici.

/**
 * Reads a flat YAML frontmatter block off the top of a file.
 *
 * Deliberately hand-rolled rather than pulling in `gray-matter`: the accepted shape is
 * a flat `key: value` list, and the other build scripts of this repository are equally
 * dependency-free. Values are trimmed and unquoted; `order` is coerced to a number and
 * `draft` to a boolean.
 *
 * @param {string} source - Raw file content.
 * @returns {{data: Object, body: string}} Parsed fields and the content below the block.
 */
function readFrontmatter(source) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source);
  if (!match) return { data: {}, body: source };

  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = /^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$/.exec(line);
    if (!field) continue;

    const key = field[1];
    const raw = field[2].trim().replace(/^["'](.*)["']$/, '$1');

    if (key === 'order') data[key] = Number(raw);
    else if (key === 'draft') data[key] = raw === 'true';
    else data[key] = raw;
  }

  return { data, body: source.slice(match[0].length) };
}

/**
 * Derives the page path and section of a content file, relative to its locale folder.
 *
 * Only two shapes are pages: `index.mdx` (the overview, outside any section) and
 * `<section>/<page>.mdx`. A section has no page of its own (sections are labels, not
 * pages), so `<section>/index.mdx` is an error, and so is any deeper nesting.
 *
 * @param {string} relative - Slash-separated path relative to `docs/content/<locale>/`.
 * @returns {{path: string, section: (string|null)}|{error: string}} The page path
 *   ('/', '/components/stat-card') and its section slug, or the reason it is refused.
 */
function classifyFile(relative) {
  const segments = relative.replace(/\.mdx$/, '').split('/');

  if (segments.length === 1) {
    return segments[0] === 'index'
      ? { path: '/', section: null }
      : { error: 'une page hors section doit être index.mdx (la Présentation)' };
  }

  if (segments.length > 2) {
    return { error: 'une page vit directement dans le dossier de sa section, sans sous-dossier' };
  }

  if (segments[1] === 'index') {
    return { error: "une section n'est pas une page : son libellé vient de _meta.json, pas d'un index.mdx" };
  }

  return { path: `/${segments[0]}/${segments[1]}`, section: segments[0] };
}

/**
 * Removes fenced code blocks and inline code spans from MDX prose.
 *
 * A `# comment` inside a shell snippet is not a heading, and a `[lien](/x)` shown as
 * code is an example, not a link: both must be invisible to the scans below.
 *
 * @param {string} body - Page content, frontmatter already removed.
 * @returns {string} The prose alone.
 */
function stripCode(body) {
  return body.replace(/^```[\s\S]*?^```/gm, '').replace(/`[^`\n]*`/g, '');
}

// Un titre de page est soit un titre Markdown `##`/`###` en début de ligne, soit le
// `title` d'un <UseCase>, que le composant rend en h3 (src/features/docs/components/
// UseCase/). Une seule expression, parcourue dans l'ordre du document : le sommaire garde
// ainsi l'ordre de lecture, quel que soit le mélange des deux formes.
//   groupe 1-2 : `## Titre` (profondeur, texte) ;
//   groupe 3-4 : `<UseCase … title="Titre"` (guillemet, texte). `[^>]*?` traverse les
//                sauts de ligne : les props d'un <UseCase> s'écrivent souvent sur plusieurs.
const HEADING_PATTERN = /^(#{2,3})[ \t]+(.+?)[ \t]*$|<UseCase\b[^>]*?\btitle=(["'])(.*?)\3/gm;

/**
 * Reduces a heading to the plain text a reader sees, without inline Markdown syntax.
 *
 * Handles links (`[x](url)` and `![x](url)` give `x`), code spans (`` `x` `` gives `x`,
 * content left untouched) and emphasis (`**x**`, `__x__`, `*x*`, `_x_` give `x`). An
 * underscore inside a word (`snake_case`) is not emphasis and stays.
 *
 * @param {string} text - Raw heading text.
 * @returns {string} The text as rendered.
 */
function stripInlineMarkdown(text) {
  // Liens d'abord : leur libellé peut contenir du code ou de l'emphase, traités ensuite.
  const unlinked = text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1');

  // `split` avec un groupe capturant alterne texte (indices pairs) et contenu de code
  // (indices impairs) : l'emphase ne s'applique qu'au texte, jamais au code.
  return unlinked
    .split(/`([^`]+)`/)
    .map((part, index) =>
      index % 2 === 1
        ? part
        : part
            .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, '$2')
            .replace(/\*(?=\S)(.+?)(?<=\S)\*/g, '$1')
            .replace(/(^|[^\w])_(?=\S)(.+?)(?<=\S)_(?!\w)/g, '$1$2'),
    )
    .join('');
}

/**
 * Extracts the h2/h3 headings of a page, in document order.
 *
 * Besides Markdown headings, the `title` of every `<UseCase>` counts as an h3: the
 * component renders it as such, with the same slug as id.
 *
 * `text` is the heading without inline Markdown (code, emphasis, links), since the table
 * of contents shows plain text. The ids come from the SAME `slugify` that
 * src/mdx-components.jsx (and UseCase) apply at render time — that shared function is the
 * whole contract making the table of contents (and the anchors checked below) point at
 * ids that actually exist. A Markdown heading is slugged from its rendered text, as
 * mdx-components does (the URL of a link is not part of it); a `<UseCase>` title is
 * rendered verbatim, so it is slugged as written.
 *
 * @param {string} body - Page content, frontmatter already removed.
 * @param {Function} slugify - The shared slug function.
 * @returns {Array<{depth: number, id: string, text: string}>} The headings.
 */
function extractHeadings(body, slugify) {
  const withoutCode = body.replace(/^```[\s\S]*?^```/gm, '');
  const headings = [];

  for (const match of withoutCode.matchAll(HEADING_PATTERN)) {
    const isMarkdown = Boolean(match[1]);
    const raw = isMarkdown ? match[2] : match[4];
    const text = stripInlineMarkdown(raw);
    headings.push({ depth: isMarkdown ? match[1].length : 3, id: slugify(isMarkdown ? text : raw), text });
  }

  return headings;
}

/**
 * Lists the internal documentation links of a page.
 *
 * Both syntaxes are read: Markdown `[texte](/chemin)` and JSX `href="/chemin"` (props of
 * MDX primitives). Code is stripped first. Only the hrefs accepted by `isDocsLink` are
 * kept — the same predicate the renderer uses to decide which links get a locale prefix.
 *
 * @param {string} body - Page content, frontmatter already removed.
 * @param {Function} isDocsLink - Shared predicate (src/features/docs/utils/docsLinks.js).
 * @returns {string[]} The hrefs, in document order, duplicates kept.
 */
function extractLinks(body, isDocsLink) {
  const prose = stripCode(body);
  const hrefs = [
    ...[...prose.matchAll(/\]\((\/[^)\s]*)\)/g)].map((match) => match[1]),
    ...[...prose.matchAll(/href=["'](\/[^"']*)["']/g)].map((match) => match[1]),
  ];

  return hrefs.filter(isDocsLink);
}

/**
 * Parses one content file into the facts the index needs.
 *
 * @param {Object} file - The file.
 * @param {string} file.relative - Path relative to its locale folder.
 * @param {string} file.source - Raw file content.
 * @param {Object} helpers - Injected ESM helpers.
 * @param {Function} helpers.slugify - Shared slug function.
 * @param {Function} helpers.isDocsLink - Shared link predicate.
 * @returns {Object} `{ path, section, title, description, order, draft, registryItem,
 *   layout, headings, links }`, or `{ error }` when the file cannot be a page.
 */
function parsePage({ relative, source }, { slugify, isDocsLink }) {
  const placement = classifyFile(relative);
  if (placement.error) return { error: placement.error };

  const { data, body } = readFrontmatter(source);
  if (!data.title) return { error: "le frontmatter n'a pas de champ « title »" };

  return {
    ...placement,
    title: data.title,
    description: data.description ?? '',
    order: Number.isFinite(data.order) ? data.order : Number.MAX_SAFE_INTEGER,
    draft: data.draft === true,
    ...(data.registryItem && { registryItem: data.registryItem }),
    ...(data.layout && { layout: data.layout }),
    headings: extractHeadings(body, slugify),
    links: extractLinks(body, isDocsLink),
  };
}

/**
 * Builds the index of one locale, falling back on the reference locale page by page.
 *
 * The REFERENCE locale (the site's default) decides the structure: which sections exist,
 * which pages they hold and in which order. Another locale only supplies wording — section
 * labels from its `_meta.json`, page titles, descriptions and bodies from its own files.
 * A page it lacks is served from the reference file and flagged `fallback: true`, so
 * that every locale exposes exactly the same paths and the language switcher never lands
 * on a 404.
 *
 * @param {Object} params - Inputs.
 * @param {string} params.locale - Locale being indexed.
 * @param {string} params.referenceLocale - The default locale.
 * @param {Map<string, Object>} params.pages - Parsed pages of `locale`, by path, each with
 *   a `file` field (path relative to docs/content).
 * @param {Map<string, Object>} params.referencePages - Parsed pages of the reference.
 * @param {Object<string, {title: string, order: number}>} params.metas - `_meta.json` of
 *   `locale`, by section slug.
 * @param {Object<string, {title: string, order: number}>} params.referenceMetas - Same,
 *   for the reference.
 * @param {string} [params.collator='fr'] - Locale used to break title ties.
 * @returns {{sections: Array<Object>, entries: Object<string, Object>, reading: string[],
 *   loaders: Object<string, string>, missing: string[], warnings: string[]}} The index.
 */
function buildLocaleIndex({ locale, referenceLocale, pages, referencePages, metas, referenceMetas, collator = 'fr' }) {
  const warnings = [];
  const missing = [];

  // Page effectivement servie pour un chemin : la traduction si elle existe (et n'est pas
  // un brouillon), sinon le fichier de référence.
  const resolve = (pagePath) => {
    const own = pages.get(pagePath);
    if (own && !own.draft) return { page: own, fallback: false };
    return { page: referencePages.get(pagePath), fallback: locale !== referenceLocale };
  };

  const byOrder = (a, b) => a.order - b.order || a.title.localeCompare(b.title, collator);

  const published = [...referencePages.values()].filter((page) => !page.draft);

  // ---------------------------------------------------------------
  // Sections : celles de la référence, dans l'ordre de ses _meta.json
  // ---------------------------------------------------------------
  const sectionSlugs = Object.keys(referenceMetas).sort((a, b) =>
    byOrder({ order: referenceMetas[a].order ?? Number.MAX_SAFE_INTEGER, title: referenceMetas[a].title },
      { order: referenceMetas[b].order ?? Number.MAX_SAFE_INTEGER, title: referenceMetas[b].title }));

  const sections = [];
  for (const slug of sectionSlugs) {
    const members = published.filter((page) => page.section === slug).sort(byOrder);

    if (members.length === 0) {
      warnings.push(`section « ${slug} » sans aucune page publiée : absente de la sidebar.`);
      continue;
    }

    let title = metas[slug]?.title;
    if (!title) {
      title = referenceMetas[slug].title;
      if (locale !== referenceLocale) warnings.push(`${locale}/${slug}/_meta.json manquant : libellé de section repris de ${referenceLocale}.`);
    }

    sections.push({
      slug,
      title,
      items: members.map((member) => ({ path: member.path, title: resolve(member.path).page.title })),
    });
  }

  // ---------------------------------------------------------------
  // Ordre de lecture — alimente précédent/suivant
  // ---------------------------------------------------------------
  // Ordre d'affichage de la sidebar aplati : la Présentation, puis chaque section suivie
  // de ses pages. Un lecteur qui enchaîne « suivant » traverse donc la doc exactement
  // comme la sidebar la présente, d'une section à l'autre.
  const reading = [];
  if (referencePages.has('/') && !referencePages.get('/').draft) reading.push('/');
  for (const section of sections) reading.push(...section.items.map((item) => item.path));

  // ---------------------------------------------------------------
  // Entrées par chemin
  // ---------------------------------------------------------------
  const sectionOf = new Map();
  for (const section of sections) {
    for (const item of section.items) sectionOf.set(item.path, section);
  }

  const entries = {};
  const loaders = {};

  reading.forEach((pagePath, index) => {
    const { page, fallback } = resolve(pagePath);
    if (fallback) missing.push(pagePath);

    const section = sectionOf.get(pagePath);
    const neighbour = (otherPath) =>
      otherPath === undefined ? null : { path: otherPath, title: resolve(otherPath).page.title };

    entries[pagePath] = {
      title: page.title,
      description: page.description,
      section: section ? { slug: section.slug, title: section.title } : null,
      headings: page.headings,
      previous: neighbour(reading[index - 1]),
      next: neighbour(reading[index + 1]),
      fallback,
      // Langue du TEXTE servi : la route la pose en `lang` sur l'<article> d'une page de
      // repli, pour que la synthèse vocale lise du français en français sur /en/….
      sourceLocale: fallback ? referenceLocale : locale,
      ...(page.registryItem && { registryItem: page.registryItem }),
      ...(page.layout && { layout: page.layout }),
    };
    loaders[pagePath] = page.file;
  });

  return { sections, entries, reading, loaders, missing, warnings };
}

/**
 * Checks every internal link of a locale's pages against that locale's index.
 *
 * Fallback pages are checked too, in the locale that serves them: a French page shown
 * under /en/… links to /en/…, whose anchors may be English once the target is translated.
 *
 * @param {Object<string, Object>} entries - `entries` of `buildLocaleIndex` for the locale.
 * @param {Array<{file: string, links: string[]}>} sources - The file served for each
 *   page, with its links.
 * @param {Function} splitDocsLink - Shared splitter (src/features/docs/utils/docsLinks.js).
 * @returns {Array<{file: string, href: string, reason: string}>} Dead links.
 */
function checkLinks(entries, sources, splitDocsLink) {
  const dead = [];

  for (const { file, links } of sources) {
    for (const href of links) {
      const { path: target, hash } = splitDocsLink(href);
      const entry = entries[target];

      if (!entry) {
        dead.push({ file, href, reason: 'aucune page à ce chemin' });
      } else if (hash && !entry.headings.some((heading) => heading.id === hash)) {
        dead.push({ file, href, reason: `aucun titre h2/h3 d'identifiant « ${hash} » sur cette page` });
      }
    }
  }

  return dead;
}

module.exports = {
  readFrontmatter,
  classifyFile,
  stripCode,
  stripInlineMarkdown,
  extractHeadings,
  extractLinks,
  parsePage,
  buildLocaleIndex,
  checkLinks,
};
