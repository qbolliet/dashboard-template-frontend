'use client';

// Importation des modules
import { useState } from 'react';
import Header from '@/features/header/components/Header/Header';
import { resolveNavigationTree } from '@/utils/navigation/resolveNavigationTree';
import siteConfig from '@config/site.config.json';
import { resolveLocalizedTree } from '@/utils/i18n/resolveLocalized';
import { expr } from '@/features/docs/utils/serializeJsx';
import { useDocsLocale } from '@/features/docs/providers/DocsLocaleProvider';
import { localizeText } from '@/features/docs/utils/localizeText';

// =================================================================
// PLAYGROUND — Header
// =================================================================
// `levels` et `logClicks` sont des molettes de démonstration, PAS des props de <Header> :
//   - `levels` coupe l'arbre du manifeste à deux ou trois niveaux, ce qui montre le choix
//     fait par `navigationType="auto"` ;
//   - `logClicks` bascule la PRÉSENCE de `onNavigationItemClick`.
//
// Le cadre d'aperçu confine le rail latéral (cf. PreviewFrame.scss, `.primary-header`).

const CLICK_TEXT = { fr: 'Dernier élément cliqué : ', en: 'Last clicked item: ' };

/**
 * Cuts a navigation tree to a maximum number of levels.
 *
 * @param {Array<Object>} nodes - Navigation tree.
 * @param {number} levels - Levels to keep.
 * @returns {Array<Object>} A new tree; the input is left untouched.
 */
const pruneTree = (nodes, levels) => nodes.map(({ children, ...node }) => (
  levels > 1 && children ? { ...node, children: pruneTree(children, levels - 1) } : node
));

export const controls = {
    levels: {
        type: 'radio',
        options: ['2', '3'],
        labels: { 2: { fr: '2 niveaux', en: '2 levels' }, 3: { fr: '3 niveaux', en: '3 levels' } },
        label: { fr: 'Profondeur de l’arbre', en: 'Tree depth' },
        default: '3',
        row: 0,
    },
    navigationType: {
        type: 'radio',
        options: ['auto', 'topbar', 'sidebar'],
        labels: {
            auto: { fr: 'Automatique', en: 'Automatic' },
            topbar: { fr: 'Barre', en: 'Top bar' },
            sidebar: { fr: 'Rail', en: 'Sidebar' },
        },
        label: { fr: 'Disposition', en: 'Layout' },
        default: 'auto',
        row: 0,
    },
    logClicks: { type: 'boolean', label: { fr: 'Suivre les clics', en: 'Track clicks' }, default: true, row: 0 },
};

// Code collé : le manifeste est lu tel quel à trois niveaux, élagué à deux.
const TREE_CODE = {
    3: `const navigationData = resolveNavigationTree(
  resolveLocalizedTree(siteConfig.navigation.tree, 'fr', 'fr'),
);`,
    2: `const prune = (nodes, levels) => nodes.map(({ children, ...node }) => (
  levels > 1 && children ? { ...node, children: prune(children, levels - 1) } : node
));
const navigationData = resolveNavigationTree(
  resolveLocalizedTree(prune(siteConfig.navigation.tree, 2), 'fr', 'fr'),
);`,
};

export const scaffold = {
    component: 'Header',
    imports: ({ logClicks }) => [
        ...(logClicks ? ["import { useState } from 'react';"] : []),
        "import Header from '@/features/header/components/Header/Header';",
        "import { resolveNavigationTree } from '@/utils/navigation/resolveNavigationTree';",
        "import { resolveLocalizedTree } from '@/utils/i18n/resolveLocalized';",
        "import siteConfig from '@config/site.config.json';",
    ],
    dataCode: ({ levels, logClicks }) => [
        TREE_CODE[levels],
        ...(logClicks ? ['const [lastClicked, setLastClicked] = useState(null);'] : []),
    ].join('\n'),
    omit: ['levels', 'logClicks'],
    // Constantes du point de vue de `toProps` : la règle « défaut omis » les retirerait.
    always: ['navigationData', 'onNavigationItemClick'],
};

export const hint = {
    fr: (
        <>
            Le bouton à trois traits ouvre le rail. Sous 1150 px de large, la barre devient un
            tiroir.
        </>
    ),
    en: (
        <>
            The three-line button opens the sidebar. Below 1150 px wide, the top bar becomes a
            drawer.
        </>
    ),
};

/**
 * Maps the control values onto real `<Header>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({ levels, navigationType, logClicks }) => ({
    navigationData: expr('navigationData', undefined),
    navigationType,
    // L'aperçu câble son propre état : cette expression ne sert qu'au code affiché.
    onNavigationItemClick: logClicks
        ? expr('(item) => setLastClicked(item.name)', undefined)
        : undefined,
    levels,
    logClicks,
});

/**
 * Language props of the preview, injected at render and absent from the generated code.
 *
 * @param {Object} context - Language of the documentation page (`locale`, `dictionary`,
 *   `formats`, `operationLabels`).
 * @returns {Object} The `locale` and `labels` props of `<Header>`, the whole dictionary.
 */
export const i18n = ({ locale, dictionary }) => ({ locale, labels: dictionary });

/**
 * Live preview of the header playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {string} props.levels - Demo-only knob: depth of the navigation tree.
 * @param {string} props.navigationType - `auto`, `topbar` or `sidebar`.
 * @param {boolean} props.logClicks - Demo-only knob toggling the click callback.
 * @param {string} props.locale - Page locale (see `i18n`), also the language of the tree.
 * @param {Object} props.labels - The page's dictionary, for the header's wording.
 * @returns {JSX.Element} The rendered header, with a click readout underneath.
 */
const HeaderPlayground = ({ levels, navigationType, logClicks, locale, labels }) => {
    const { defaultLocale } = useDocsLocale();
    const [lastClicked, setLastClicked] = useState(null);
    const navigationData = resolveNavigationTree(
        resolveLocalizedTree(pruneTree(siteConfig.navigation.tree, Number(levels)), locale, defaultLocale),
    );

    return (
        <>
            {/* `key` : un changement de disposition repart d'un état de navigation neuf. */}
            <Header
                key={`${levels}-${navigationType}`}
                navigationData={navigationData}
                navigationType={navigationType}
                locale={locale}
                labels={labels}
                onNavigationItemClick={logClicks ? (item) => setLastClicked(item.name) : undefined}
            />
            {logClicks && (
                <p>{localizeText(CLICK_TEXT, locale, defaultLocale)}{lastClicked ?? '—'}</p>
            )}
        </>
    );
};

export default HeaderPlayground;
