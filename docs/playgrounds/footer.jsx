'use client';

// Importation des modules
import Footer from '@/features/footer/components/Footer/Footer';

// =================================================================
// PLAYGROUND — Footer
// =================================================================
// Deux textes : la mention de droits, visible, et le texte de remplacement du logo, passé
// dans `labels`. Les défauts du playground diffèrent de ceux du composant : `always` écrit
// donc les deux props dans le code.

export const controls = {
    copyrightText: {
        type: 'text',
        label: { fr: 'Mention de droits', en: 'Copyright line' },
        default: { fr: '© 2026 Mon observatoire', en: '© 2026 My observatory' },
        row: 0,
    },
    logoAlt: {
        type: 'text',
        label: { fr: 'Texte de remplacement du logo', en: 'Logo alternative text' },
        default: { fr: 'Accueil du site', en: 'Site home' },
        row: 0,
    },
};

export const scaffold = {
    component: 'Footer',
    imports: ["import Footer from '@/features/footer/components/Footer/Footer';"],
    always: ['copyrightText', 'labels'],
};

export const hint = {
    fr: <>Sur un écran étroit, le logo et la mention s&apos;empilent.</>,
    en: <>On a narrow screen, the logo and the line stack up.</>,
};

/**
 * Maps the control values onto real `<Footer>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({ copyrightText, logoAlt }) => ({
    copyrightText,
    labels: { logoAlt },
});

/**
 * Language props of the preview, injected at render and absent from the generated code.
 *
 * @param {Object} context - Language of the documentation page (`locale`, `dictionary`,
 *   `formats`, `operationLabels`).
 * @returns {Object} The `footer` namespace, merged under the `labels` the controls build.
 */
export const i18n = ({ dictionary }) => ({ pageLabels: dictionary.footer });

/**
 * Live preview of the footer playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {Object} props.pageLabels - Footer wording in the page language.
 * @param {Object} props.labels - Wording built from the controls, which wins.
 * @returns {JSX.Element} The rendered footer.
 */
const FooterPlayground = ({ pageLabels, labels, ...props }) => (
    <Footer {...props} labels={{ ...pageLabels, ...labels }} />
);

export default FooterPlayground;
