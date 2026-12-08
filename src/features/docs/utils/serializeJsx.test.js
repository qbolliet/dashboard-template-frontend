import { describe, it, expect } from 'vitest';
import { serializeJsx, unwrapExpr, defaultsOf } from './serializeJsx';
import { localizeText } from './localizeText';
import * as languageSwitcher from '@docs/playgrounds/language-switcher.jsx';
import * as tabs from '@docs/playgrounds/tabs.jsx';
import * as statCard from '@docs/playgrounds/stat-card.jsx';
import * as selectMenu from '@docs/playgrounds/select-menu.jsx';
import * as toolbar from '@docs/playgrounds/toolbar.jsx';
import * as skipLink from '@docs/playgrounds/skip-link.jsx';

// =================================================================
// COHÉRENCE CODE GÉNÉRÉ ↔ APERÇU des playgrounds
// =================================================================
// Le dispositif tient sur une promesse (cf. ComponentPlayground.jsx) : on sérialise
// exactement ce qu'on rend. Ces tests la vérifient pour les deux playgrounds dont une
// molette de DÉMONSTRATION pilotait l'aperçu sans jamais atteindre le code généré.

/** Mimics ComponentPlayground: localize defaults, derive props, then serialize the way it does. */
const generate = (schema, overrides = {}, locale = 'fr') => {
    const controls = Object.fromEntries(
        Object.entries(schema.controls).map(([key, control]) => [
            key,
            { ...control, default: localizeText(control.default, locale, 'fr') },
        ]),
    );
    const values = { ...defaultsOf(controls), ...overrides };
    const derive = schema.toProps ?? ((current) => current);
    const props = derive(values);
    const defaults = derive(defaultsOf(controls));

    return { code: serializeJsx(schema.scaffold, props, defaults), rendered: unwrapExpr(props) };
};

describe('playground language-switcher', () => {
    it('writes no `languages` at the default count', () => {
        const { code } = generate(languageSwitcher);
        expect(code).not.toContain('languages');
    });

    it('reflects a smaller count in the code AND in the rendered list', () => {
        const { code, rendered } = generate(languageSwitcher, { languageCount: 3 });

        expect(rendered.languages.map((language) => language.code)).toEqual(['fr', 'en', 'es']);
        expect(code).toContain('languages={[');
        expect(code).toContain("{ code: 'es', country: 'ES', name: 'Español' }");
        expect(code).not.toContain("code: 'de'");
    });

    it('goes past the eight default languages when the control allows it', () => {
        const max = languageSwitcher.controls.languageCount.max;
        expect(max).toBeGreaterThan(8);

        const { code, rendered } = generate(languageSwitcher, { languageCount: max });
        expect(rendered.languages).toHaveLength(max);
        expect(code.match(/code: '/g)).toHaveLength(max);
    });

    it('keeps the rendered list and the generated list identical', () => {
        const { code, rendered } = generate(languageSwitcher, { languageCount: 10 });
        for (const { code: language } of rendered.languages) expect(code).toContain(`code: '${language}'`);
    });

    it('forwards the other controls as plain props', () => {
        const { code } = generate(languageSwitcher, { menuAlign: 'right', compact: true });
        expect(code).toContain('menuAlign="right"');
        expect(code).toMatch(/\bcompact\b/);
    });
});

describe('playground tabs', () => {
    it('adds the icons to the code when « Icônes » is on', () => {
        const { code } = generate(tabs, { showIcons: true });

        expect(code).toContain("import { GridIcon, PulseIcon, UsersIcon, CogIcon } from '@/components/icons';");
        expect(code).toContain('<Tab value="apercu" icon={<GridIcon />}>Aperçu</Tab>');
        expect(code).toContain('icon={<CogIcon />}');
    });

    it('leaves the icons out of the code when « Icônes » is off', () => {
        const { code } = generate(tabs, { showIcons: false });

        expect(code).not.toContain('icon');
        expect(code).not.toContain('@/components/icons');
        expect(code).toContain('<Tab value="apercu">Aperçu</Tab>');
    });

    it('lists in the code the same tabs the preview renders', () => {
        const { code } = generate(tabs, { showIcons: false });
        for (const tab of ['apercu', 'activite', 'equipe', 'reglages']) expect(code).toContain(`value="${tab}"`);
    });

    it('never writes the demonstration knob as an attribute of <Tabs>', () => {
        expect(generate(tabs, { showIcons: true }).code).not.toContain('showIcons');
    });
});

describe('enveloppe du code généré', () => {
    const scaffold = { component: 'Badge', imports: ["import { Badge } from '@/components/ui';"] };

    it('exporte un composant de démonstration, sans directive client sans hook', () => {
        expect(serializeJsx(scaffold, { tone: 'positive' })).toBe([
            "import { Badge } from '@/components/ui';",
            'const BadgeDemo = () => (\n  <Badge tone="positive" />\n);',
            'export default BadgeDemo;',
        ].join('\n\n'));
    });

    it('place les données dans le corps et ajoute « use client » quand elles appellent un hook', () => {
        const code = serializeJsx(
            { ...scaffold, dataCode: 'const [value, setValue] = useState(null);' },
            { value: 'x' },
        );

        expect(code.startsWith("'use client';\n\n")).toBe(true);
        expect(code).toContain(
            'const BadgeDemo = () => {\n  const [value, setValue] = useState(null);\n\n  return (\n    <Badge value="x" />\n  );\n};',
        );
        expect(code.endsWith('export default BadgeDemo;')).toBe(true);
    });

    it('laisse vides les lignes vides des données (pas d’espaces de fin)', () => {
        const code = serializeJsx({ ...scaffold, dataCode: 'const a = 1;\n\nconst b = 2;' }, {});
        expect(code).toContain('  const a = 1;\n\n  const b = 2;');
    });

    it('accepte des données calculées à partir des props', () => {
        const code = serializeJsx(
            { ...scaffold, dataCode: ({ value }) => `const seed = '${value}';` },
            { value: 'y' },
        );

        expect(code).toContain("const seed = 'y';");
    });

    it('ajoute « use client » au playground select-menu, qui tient un état', () => {
        expect(generate(selectMenu).code.startsWith("'use client';")).toBe(true);
    });
});

describe('playground stat-card', () => {
    it("n'importe l'icône que si la carte l'affiche", () => {
        expect(generate(statCard).code).toContain("import { UsersIcon } from '@/components/icons';");

        const { code } = generate(statCard, { showIcon: false });
        expect(code).not.toContain('UsersIcon');
        expect(code).not.toContain('icon');
    });

    it('écrit les textes de démonstration dans la langue de la page', () => {
        expect(generate(statCard).code).toContain('title="Chiffre d\'affaires"');
        expect(generate(statCard, {}, 'en').code).toContain('title="Revenue"');
        expect(generate(statCard, {}, 'en').code).toContain('footerTitle="Up this month"');
    });

    it('retire la ligne du pied quand son champ est vidé', () => {
        expect(generate(statCard, { footerNote: '' }).code).not.toContain('footerNote');
    });
});

describe('playgrounds avec balisage englobant', () => {
    it('écrit l’hôte sans lequel la barre d’outils resterait invisible', () => {
        const { code } = generate(toolbar);
        expect(code).toContain('<div className="hover-toolbar-host"');
        expect(code).toContain('<HoverToolbar');
        expect(code.startsWith("'use client';")).toBe(true);
    });

    it('suit les molettes de la barre d’outils dans `groups`', () => {
        expect(generate(toolbar).code).toContain('<DownloadIcon />');

        const { code } = generate(toolbar, { withExport: false, captions: true });
        expect(code).not.toContain('DownloadIcon');
        expect(code).toContain("caption: 'Zoom'");
        expect(code).not.toContain('captions');
    });

    it('écrit la cible du lien d’évitement', () => {
        const { code } = generate(skipLink);
        expect(code).toContain('<SkipLink href="#contenu-demo">');
        expect(code).toContain('<main id="contenu-demo">');
    });
});
