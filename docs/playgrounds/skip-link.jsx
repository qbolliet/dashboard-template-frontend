'use client';

// Importation des modules
import SkipLink from '@/components/common/SkipLink/SkipLink';

// =================================================================
// PLAYGROUND — SkipLink
// =================================================================
// `text` est le contenu du lien : listé dans `scaffold.omit`, il ne sert qu'aux enfants.
// Le lien n'a de sens qu'avec une navigation à sauter et une cible : `scaffold.wrap` les
// écrit autour de l'élément.
//
// PLACEMENT. Le lien est `position: fixed`, donc ancré à la fenêtre. `contain: layout` fait
// du cadre son bloc conteneur : le lien apparaît dans l'aperçu, et non en haut de la page.

export const frame = { contain: 'layout', '--docs-demo-justify': 'flex-end' };

const NAV_ITEMS = ['Accueil', 'Indicateurs', 'À propos'];

export const controls = {
    text: {
        type: 'text',
        label: { fr: 'Texte du lien', en: 'Link text' },
        default: { fr: 'Passer au contenu', en: 'Skip to content' },
    },
};

export const scaffold = {
    component: 'SkipLink',
    imports: ["import SkipLink from '@/components/common/SkipLink/SkipLink';"],
    omit: ['text'],
    always: ['href'],
    children: ({ text }) => `  ${text}`,
    wrap: (element, indent) => [
        '<>',
        indent(element, 2),
        '  <nav aria-label="Menu">',
        ...NAV_ITEMS.map((item) => `    <a href="#">${item}</a>`),
        '  </nav>',
        '  <main id="contenu-demo">Contenu principal</main>',
        '</>',
    ].join('\n'),
};

export const hint = {
    fr: (
        <>
            Cliquez dans le cadre, puis appuyez sur <code>Tab</code> : le lien apparaît après le
            bouton de thème. La touche <code>Entrée</code> envoie alors le focus sur le contenu.
        </>
    ),
    en: (
        <>
            Click inside the frame, then press <code>Tab</code>: the link appears after the theme
            button. Pressing <code>Enter</code> then moves focus to the content.
        </>
    ),
};

/**
 * Maps the control values onto real `<SkipLink>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({ text }) => ({ href: '#contenu-demo', text });

/**
 * Live preview of the skip-link playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {string} props.href - Target of the link.
 * @param {string} props.text - Demo-only content of the link.
 * @returns {JSX.Element} The skip link, a menu to skip and its target.
 */
const SkipLinkPlayground = ({ href, text }) => (
    <>
        <SkipLink href={href}>{text}</SkipLink>
        <nav aria-label="Menu de démonstration" style={{ display: 'flex', gap: 'var(--spacing-xl)' }}>
            {NAV_ITEMS.map((item) => <a key={item} href={href}>{item}</a>)}
        </nav>
        <section
            id={href.slice(1)}
            aria-label="Contenu principal"
            style={{
                padding: 'var(--spacing-2xl)',
                border: '1px dashed hsl(var(--color-border))',
                borderRadius: 'var(--border-radius-lg)',
            }}>
            Contenu principal
        </section>
    </>
);

export default SkipLinkPlayground;
