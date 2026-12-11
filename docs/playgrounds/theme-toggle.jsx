'use client';

// Importation des modules
import { useSyncExternalStore } from 'react';
import ThemeToggleButton from '@/features/theme/components/ThemeToggleButton/ThemeToggleButton';
import { useTheme } from '@/features/theme/hooks/useTheme';
import { expr } from '@/features/docs/utils/serializeJsx';
import { useDocsLocale } from '@/features/docs/providers/DocsLocaleProvider';
import { localizeText } from '@/features/docs/utils/localizeText';

// =================================================================
// PLAYGROUND — ThemeToggleButton
// =================================================================
// La seule prop du bouton est `labels`. `labelsLanguage` la pilote : en anglais, les
// défauts du composant s'appliquent et la prop disparaît du code ; en français, l'objet
// complet est écrit, comme un site le passe depuis son dictionnaire. Le contrôle part de
// la langue de la page. `showTheme` est une molette de démonstration, qui affiche le thème
// lu par `useTheme()`.
//
// Le cadre d'aperçu fournit son propre <ThemeScope> : le bouton ne bascule que le cadre.

const FRENCH_LABELS = {
    light: 'clair',
    dark: 'sombre',
    toggle: 'Basculer entre thème clair et sombre',
    switchTo: 'Passer au thème {next}',
    current: 'Changer de thème. Thème actuel : {current}. Activer le thème {next}.',
};

const FRENCH_LABELS_CODE = [
    '{',
    ...Object.entries(FRENCH_LABELS).map(([key, value]) => `    ${key}: '${value}',`),
    '  }',
].join('\n');

const STATE_TEXT = {
    fr: 'Thème actif : ',
    en: 'Active theme: ',
};

export const controls = {
    labelsLanguage: {
        type: 'radio',
        options: ['fr', 'en'],
        labels: { fr: { fr: 'Français', en: 'French' }, en: { fr: 'Anglais', en: 'English' } },
        label: { fr: 'Libellés du bouton', en: 'Button wording' },
        // La langue de la page : en français, l'objet de libellés apparaît dans le code.
        default: { fr: 'fr', en: 'en' },
        row: 0,
    },
    showTheme: { type: 'boolean', label: { fr: 'Afficher le thème actif', en: 'Show the active theme' }, default: true, row: 0 },
};

export const frame = { '--docs-demo-content-align': 'center' };

export const scaffold = {
    component: 'ThemeToggleButton',
    imports: [
        "import ThemeProvider from '@/features/theme/providers/ThemeProvider';",
        "import ThemeToggleButton from '@/features/theme/components/ThemeToggleButton/ThemeToggleButton';",
    ],
    omit: ['labelsLanguage', 'showTheme'],
    // Écrit même au défaut du contrôle : sur une page française, c'est l'objet français.
    always: ['labels'],
    // Le bouton lit le thème d'un fournisseur : le code collé le monte.
    wrap: (element, indent) => ['<ThemeProvider>', indent(element, 2), '</ThemeProvider>'].join('\n'),
};

export const hint = {
    fr: (
        <>
            Ici, le bouton ne bascule que le cadre d&apos;aperçu. Les libellés se lisent dans
            son infobulle.
        </>
    ),
    en: (
        <>
            Here the button only flips the preview frame. Its wording shows in the tooltip.
        </>
    ),
};

// Le serveur rend toujours le thème clair : le thème ne s'écrit qu'après hydratation.
const subscribe = () => () => {};

/**
 * Maps the control values onto real `<ThemeToggleButton>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({ labelsLanguage, showTheme }) => ({
    labels: labelsLanguage === 'fr' ? expr(FRENCH_LABELS_CODE, FRENCH_LABELS) : undefined,
    labelsLanguage,
    showTheme,
});

/**
 * Live preview of the theme-toggle playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {Object} [props.labels] - Wording passed to the button.
 * @param {boolean} props.showTheme - Demo-only knob showing the active theme.
 * @returns {JSX.Element} The button, with the active theme underneath.
 */
const ThemeTogglePlayground = ({ labels, showTheme }) => {
    const { theme } = useTheme();
    const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
    const { locale, defaultLocale } = useDocsLocale();

    return (
        <>
            <ThemeToggleButton labels={labels} />
            {showTheme && (
                <p>{localizeText(STATE_TEXT, locale, defaultLocale)}<code>{hydrated ? theme : '…'}</code></p>
            )}
        </>
    );
};

export default ThemeTogglePlayground;
