import { describe, it, expect } from 'vitest';
import closure from './check-registry-closure.js';

const { checkRegistry, formatReport, extractClasses, analyseStylesheet } = closure;

// Projet fictif en mémoire : un socle de tokens, un item VALIDE, un item INVALIDE, un item
// tiers qui déclare une variable, un exemple, et une feuille de style que rien ne
// distribue (l'équivalent de styles-app).
const SOURCES = {
  'src/base/tokens.scss': `:root { --color-a: 1; }
[data-theme="dark"] { --color-dark-only: 2; }
@media (min-width: 40rem) {
  :root { --space-wide: 3; }
}
.shared { color: red; }
`,
  'src/base/helper.js': 'export const helper = 1;\n',
  'src/app/globals.scss': `.sr-only { position: absolute; }
.shared { color: blue; }
.page {
  &__title { font-weight: bold; }
}
`,
  'src/other/other.scss': ':root { --other-token: 1; }\n',
  'src/other/other.js': 'export const other = 1;\n',

  'src/valid/Valid.scss': `@use '../base/tokens';
.valid {
  --local: 1rem;
  color: hsl(var(--color-a));
  background: hsl(var(--color-dark-only));
  margin: var(--space-wide);
  padding: var(--local);
  width: var(--from-js);
  height: var(--from-set-property);
  border: var(--missing, 1px) solid hsl(var(--fallback, var(--color-a)));
  &__title { color: var(--host-token); }
  &--active:hover { color: red; }
}
`,
  'src/valid/Valid.jsx': `import './Valid.scss';
import { helper } from '@/base/helper';

const Valid = ({ element }) => {
  element.style.setProperty('--from-set-property', \`\${helper}px\`);
  return (
    <div className="valid shared" style={{ '--from-js': '2px' }}>
      <h3 className={\`valid__title \${helper ? 'valid--active' : ''}\`}>Titre</h3>
    </div>
  );
};

export default Valid;
`,

  'src/invalid/Invalid.scss': `/* Commentaire
   sur trois
   lignes */
.invalid {
  color: var(--nowhere);
  background: var(--other-token);
}
`,
  'src/invalid/Invalid.jsx': `import '@/i18n/config';
import './missing';
import { other } from '@/other/other';

const Invalid = ({ open }) => (
  <div className={\`invalid \${open ? 'is-open' : ''}\`}>
    <span className="sr-only">{other}</span>
    <span className={\`sr-only \${open}\`}>b</span>
    <span className="page__title">c</span>
  </div>
);

export default Invalid;
`,

  // Exemples : installables comme les autres items, donc vérifiés de la même façon.
  'registry/examples/demo.jsx': `import { other } from '@/other/other';
export default () => <p className="sr-only">{other}</p>;
`,
  'registry/examples/demo-ok.jsx': `import { other } from '@/other/other';
export default () => <p>{other}</p>;
`,
};

// Résolveur simulé : la vraie résolution est celle de scripts/lib/resolveImports.js,
// testée par son usage dans build-inventory. Ici, une table suffit.
const RESOLUTIONS = {
  '../base/tokens': { kind: 'file', path: 'src/base/tokens.scss' },
  './Valid.scss': { kind: 'file', path: 'src/valid/Valid.scss' },
  '@/base/helper': { kind: 'file', path: 'src/base/helper.js' },
  '@/i18n/config': { kind: 'file', path: 'src/i18n/config.js' },
  '@/other/other': { kind: 'file', path: 'src/other/other.js' },
  react: { kind: 'npm', package: 'react' },
};

const file = (path) => ({ path, type: 'registry:file', target: `~/${path}` });

const ITEMS = [
  { name: 'base', type: 'registry:file', registryDependencies: [], files: [file('src/base/tokens.scss'), file('src/base/helper.js')] },
  { name: 'other', type: 'registry:lib', registryDependencies: ['base'], files: [file('src/other/other.scss'), file('src/other/other.js')] },
  { name: 'valid', type: 'registry:ui', registryDependencies: ['base'], files: [file('src/valid/Valid.jsx'), file('src/valid/Valid.scss')] },
  { name: 'invalid', type: 'registry:ui', registryDependencies: ['base'], files: [file('src/invalid/Invalid.jsx'), file('src/invalid/Invalid.scss')] },
  {
    name: 'demo',
    type: 'registry:block',
    registryDependencies: ['invalid'],
    files: [file('registry/examples/demo.jsx')],
    meta: { example: true },
  },
  {
    name: 'demo-ok',
    type: 'registry:block',
    registryDependencies: ['other'],
    files: [file('registry/examples/demo-ok.jsx')],
    meta: { example: true },
  },
];

// Les items sans défaut (et l'exemple qui n'en dépend pas).
const SOUND_ITEMS = ITEMS.filter((item) => !['invalid', 'demo'].includes(item.name));

const project = (overrides = {}) => ({
  items: ITEMS,
  readSource: (path) => SOURCES[path] ?? null,
  resolveImport: (specifier) => RESOLUTIONS[specifier] ?? { kind: 'unresolved' },
  styleFiles: Object.keys(SOURCES).filter((path) => path.endsWith('.scss')),
  hostProvided: new Map([['--host-token', 'fourni par le site hôte']]),
  ...overrides,
});

const problemsOf = (result, item) => result.problems.filter((problem) => problem.item === item);
const subjects = (problems) => problems.map((problem) => `${problem.rule} ${problem.subject} :${problem.line}`).sort();

describe('checkRegistry — item valide', () => {
  it("ne signale rien : replis, déclarations conditionnelles, variables posées en JS, @use du socle, classes partagées avec la fermeture", () => {
    expect(problemsOf(checkRegistry(project()), 'valid')).toEqual([]);
  });

  it('respecte hostProvided : sans elle, la variable de l’hôte est signalée', () => {
    const result = checkRegistry(project({ hostProvided: new Map() }));
    expect(subjects(problemsOf(result, 'valid'))).toEqual(['variable --host-token :11']);
  });
});

describe('checkRegistry — item invalide', () => {
  const problems = problemsOf(checkRegistry(project()), 'invalid');

  it('signale chaque défaut, avec sa ligne exacte (après un commentaire de bloc multiligne)', () => {
    expect(subjects(problems)).toEqual([
      'class .page__title :9',
      'class .sr-only :7',
      'class .sr-only :8',
      'import ./missing :2',
      'import @/i18n/config :1',
      'import @/other/other :3',
      'variable --nowhere :5',
      'variable --other-token :6',
    ]);
  });

  it('suggère l’item qui déclare la variable, ou un repli quand personne ne la déclare', () => {
    const bySubject = Object.fromEntries(problems.map((problem) => [problem.subject, problem]));
    expect(bySubject['--other-token'].hint).toMatch(/^Declared by: other\./);
    expect(bySubject['--nowhere'].hint).toMatch(/^No distributed item declares it/);
    expect(bySubject['.sr-only'].message).toContain('src/app/globals.scss');
    expect(bySubject['.sr-only'].hint).toContain('visually-hidden');
    expect(bySubject['@/i18n/config'].message).toContain('which no item distributes');
    expect(bySubject['@/other/other'].message).toContain('belongs to other');
    expect(bySubject['./missing'].message).toContain('does not resolve');
  });

  it('vérifie aussi les exemples : un import hors de leurs @item est signalé', () => {
    const result = checkRegistry(project());
    expect(subjects(problemsOf(result, 'demo'))).toEqual(['class .sr-only :2', 'import @/other/other :1']);
    expect(problemsOf(result, 'demo-ok')).toEqual([]);
  });
});

describe('checkRegistry — exceptions connues', () => {
  it('masque une exception qui correspond, et signale une exception périmée', () => {
    const gap = { rule: 'import', item: 'invalid', file: 'src/invalid/Invalid.jsx', subject: '@/i18n/config', reason: 'test' };
    const stale = { rule: 'variable', item: 'valid', file: 'src/valid/Valid.scss', subject: '--gone', reason: 'test' };
    const result = checkRegistry(project({ knownGaps: [gap, stale] }));

    expect(result.problems.some((problem) => problem.subject === '@/i18n/config')).toBe(false);
    expect(result.staleGaps).toEqual([stale]);
    expect(result.stats.knownGaps).toBe(1);
  });
});

describe('formatReport', () => {
  it('groupe par item et donne fichier:ligne, la variable et la suggestion', () => {
    const { ok, text } = formatReport(checkRegistry(project()));
    expect(ok).toBe(false);
    expect(text).toContain('problem(s) in 2 item(s).');
    expect(text).toContain('\n  invalid\n');
    expect(text).toContain("Declare it in the example's header (@item other)");
    expect(text).toContain('src/invalid/Invalid.scss:6 — reads var(--other-token) without a fallback');
    expect(text).toContain('Declared by: other.');
  });

  it('liste les exceptions périmées', () => {
    const stale = { rule: 'import', item: 'valid', file: 'src/valid/Valid.jsx', subject: '@/gone', reason: 'test' };
    const { ok, text } = formatReport(checkRegistry(project({ items: SOUND_ITEMS, knownGaps: [stale] })));
    expect(ok).toBe(false);
    expect(text).toContain('stale known gaps');
    expect(text).toContain('import · valid · src/valid/Valid.jsx · @/gone');
  });

  it('résume un contrôle réussi', () => {
    const { ok, text } = formatReport(checkRegistry(project({ items: SOUND_ITEMS })));
    expect(ok).toBe(true);
    expect(text).toMatch(/^check-registry-closure: OK — 4 items/);
  });
});

describe('analyse des feuilles de style', () => {
  it('développe les suffixes & à travers les at-rules', () => {
    const classes = extractClasses('.a { @media (min-width: 1px) { &--b { x: y; } } &.c { } .d &__e { } }');
    expect([...classes].sort()).toEqual(['a', 'a--b', 'a__e', 'c', 'd']);
  });

  it('ne prend ni un modificateur BEM pour une déclaration, ni un repli pour une lecture', () => {
    const { declared, reads } = analyseStylesheet('.a {\n  &--active:hover { color: var(--x, var(--y)); }\n  --z: 1;\n}\n');
    expect([...declared]).toEqual(['--z']);
    expect(reads).toEqual([{ name: '--y', line: 2 }]);
  });
});
