import { describe, it, expect } from 'vitest';
import docsIndex from './docsIndex.js';
import { slugify } from '../../src/utils/format/slugify.js';
import { isDocsLink, splitDocsLink } from '../../src/features/docs/utils/docsLinks.js';

const {
  readFrontmatter,
  classifyFile,
  stripInlineMarkdown,
  extractHeadings,
  extractLinks,
  parsePage,
  buildLocaleIndex,
  checkLinks,
} = docsIndex;

const helpers = { slugify, isDocsLink };

/** Parses a fake page and attaches its file, as the script does. */
const page = (locale, relative, source) => ({
  ...parsePage({ relative, source }, helpers),
  file: `${locale}/${relative}`,
});

const mdx = (title, body = '', extra = '') => `---\ntitle: ${title}\n${extra}---\n\n${body}`;

describe('readFrontmatter', () => {
  it('lit un bloc plat, déguillemette et type order/draft', () => {
    const { data, body } = readFrontmatter('---\ntitle: "Tabs"\norder: 2\ndraft: true\n---\nTexte');
    expect(data).toEqual({ title: 'Tabs', order: 2, draft: true });
    expect(body).toBe('Texte');
  });

  it('renvoie un objet vide sans frontmatter', () => {
    expect(readFrontmatter('# Titre').data).toEqual({});
  });
});

describe('classifyFile', () => {
  it('accepte la Présentation et les pages de section', () => {
    expect(classifyFile('index.mdx')).toEqual({ path: '/', section: null });
    expect(classifyFile('components/stat-card.mdx')).toEqual({ path: '/components/stat-card', section: 'components' });
  });

  it("refuse un index de section, une page hors section et l'imbrication", () => {
    expect(classifyFile('components/index.mdx').error).toMatch(/_meta\.json/);
    expect(classifyFile('autre.mdx').error).toBeDefined();
    expect(classifyFile('a/b/c.mdx').error).toBeDefined();
  });
});

describe('extractHeadings / extractLinks', () => {
  const body = [
    '## Premier titre',
    '```sh',
    '# pas un titre',
    '[faux](/dans/le/code)',
    '```',
    '### Sous-titre',
    'Voir [la page](/components/tabs#api), `[code](/en/ligne)`,',
    '[externe](https://exemple.org), [fichier](/r/stat-card.json) et <CardLink href="/features/chart" />.',
  ].join('\n');

  it('ignore les titres des blocs de code', () => {
    expect(extractHeadings(body, slugify)).toEqual([
      { depth: 2, id: 'premier-titre', text: 'Premier titre' },
      { depth: 3, id: 'sous-titre', text: 'Sous-titre' },
    ]);
  });

  it("compte le titre d'un <UseCase> comme un h3, dans l'ordre du document", () => {
    const withUseCases = [
      '## Usages',
      '<UseCase title="Afficher une évolution" example="stat-card-basic">',
      'Texte.',
      '</UseCase>',
      '<UseCase',
      '  example="stat-card-grid"',
      "  title='Comparer plusieurs indicateurs'>",
      '</UseCase>',
      '## API',
    ].join('\n');

    expect(extractHeadings(withUseCases, slugify)).toEqual([
      { depth: 2, id: 'usages', text: 'Usages' },
      { depth: 3, id: 'afficher-une-evolution', text: 'Afficher une évolution' },
      { depth: 3, id: 'comparer-plusieurs-indicateurs', text: 'Comparer plusieurs indicateurs' },
      { depth: 2, id: 'api', text: 'API' },
    ]);
  });

  it('ne garde que les liens de doc hors code', () => {
    expect(extractLinks(body, isDocsLink)).toEqual(['/components/tabs#api', '/features/chart']);
  });
});

describe('extractHeadings — syntaxe Markdown en ligne', () => {
  // Texte tel que src/mdx-components.jsx le voit : `toText` des enfants rendus, soit le
  // texte sans la syntaxe. `rendered` est écrit à la main, titre par titre.
  const cases = [
    ['code', '### Le champ `fields`', 'Le champ fields', 'le-champ-fields'],
    ['code contenant des soulignés', '## Prop `my_long_name`', 'Prop my_long_name', 'prop-my-long-name'],
    ['emphase forte', '## Un **vrai** titre', 'Un vrai titre', 'un-vrai-titre'],
    ['emphase *', '## Un *vrai* titre', 'Un vrai titre', 'un-vrai-titre'],
    ['emphase _', '## Un _vrai_ titre', 'Un vrai titre', 'un-vrai-titre'],
    ['lien', '### Voir [la page](/components/tabs#api)', 'Voir la page', 'voir-la-page'],
    ['lien avec code', '### Voir [`Tabs`](/components/tabs)', 'Voir Tabs', 'voir-tabs'],
    ['souligné dans un mot', '## snake_case_name', 'snake_case_name', 'snake-case-name'],
  ];

  it.each(cases)('%s : texte nu et id identique au rendu', (_name, source, rendered, id) => {
    expect(extractHeadings(source, slugify)).toEqual([{ depth: source.startsWith('###') ? 3 : 2, id, text: rendered }]);
    // L'id est celui que mdx-components.jsx pose : slugify du texte rendu.
    expect(extractHeadings(source, slugify)[0].id).toBe(slugify(rendered));
  });

  it("l'id d'un titre sans lien est celui du texte d'origine", () => {
    for (const [, source, , id] of cases.filter(([name]) => !name.startsWith('lien'))) {
      expect(slugify(source.replace(/^#+\s+/, ''))).toBe(id);
    }
  });

  it("nettoie aussi le titre d'un <UseCase>, sans changer son id", () => {
    const body = '<UseCase title="Lire `fields` en **gras**" example="x"></UseCase>';
    expect(extractHeadings(body, slugify)).toEqual([
      { depth: 3, id: slugify('Lire `fields` en **gras**'), text: 'Lire fields en gras' },
    ]);
  });

  it('stripInlineMarkdown laisse le texte simple intact', () => {
    expect(stripInlineMarkdown('Titre simple')).toBe('Titre simple');
    expect(stripInlineMarkdown('2 * 3 et 4 * 5')).toBe('2 * 3 et 4 * 5');
  });
});

describe('buildLocaleIndex', () => {
  const metas = {
    fr: { components: { title: 'Composants', order: 2 }, introduction: { title: 'Introduction', order: 1 } },
    en: { components: { title: 'Components', order: 2 } },
  };

  const fr = new Map(
    [
      page('fr', 'index.mdx', mdx('Présentation')),
      page('fr', 'components/tabs.mdx', mdx('Tabs', '## API', 'order: 2\n')),
      page('fr', 'components/stat-card.mdx', mdx('StatCard', '', 'order: 1\n')),
      page('fr', 'introduction/objective.mdx', mdx('Objectif')),
      page('fr', 'introduction/brouillon.mdx', mdx('Brouillon', '', 'draft: true\n')),
    ].map((p) => [p.path, p]),
  );
  const en = new Map([page('en', 'components/tabs.mdx', mdx('Tabs (en)', '## API'))].map((p) => [p.path, p]));

  const build = (locale, pages) =>
    buildLocaleIndex({
      locale,
      referenceLocale: 'fr',
      pages,
      referencePages: fr,
      metas: metas[locale],
      referenceMetas: metas.fr,
    });

  it("suit l'ordre de lecture : Présentation, puis sections et pages triées", () => {
    const index = build('fr', fr);
    expect(index.reading).toEqual(['/', '/introduction/objective', '/components/stat-card', '/components/tabs']);
    expect(index.entries['/introduction/objective'].previous).toEqual({ path: '/', title: 'Présentation' });
    expect(index.entries['/components/tabs'].next).toBeNull();
    expect(index.entries['/components/stat-card'].section).toEqual({ slug: 'components', title: 'Composants' });
    expect(index.missing).toEqual([]);
  });

  it('sert les pages manquantes depuis la référence, marquées fallback', () => {
    const index = build('en', en);
    expect(index.reading).toEqual(['/', '/introduction/objective', '/components/stat-card', '/components/tabs']);
    expect(index.entries['/components/tabs']).toMatchObject({ title: 'Tabs (en)', fallback: false, sourceLocale: 'en' });
    expect(index.entries['/components/stat-card']).toMatchObject({ fallback: true, sourceLocale: 'fr' });
    expect(index.loaders['/components/stat-card']).toBe('fr/components/stat-card.mdx');
    expect(index.loaders['/components/tabs']).toBe('en/components/tabs.mdx');
    expect(index.missing).toEqual(['/', '/introduction/objective', '/components/stat-card']);
  });

  it("reprend le libellé de section de la référence quand _meta.json manque, et l'annonce", () => {
    const index = build('en', en);
    expect(index.sections.map((s) => s.title)).toEqual(['Introduction', 'Components']);
    expect(index.warnings.join('\n')).toMatch(/en\/introduction\/_meta\.json is missing/);
  });

  it('contrôle les pages et les ancres des liens internes', () => {
    const index = build('fr', fr);
    const dead = checkLinks(
      index.entries,
      [{ file: 'fr/index.mdx', links: ['/components/tabs#api', '/components/tabs#absent', '/inexistant'] }],
      splitDocsLink,
    );
    expect(dead.map((d) => d.href)).toEqual(['/components/tabs#absent', '/inexistant']);
  });
});
