// Importation des modules
import InfoIcon from '@/components/icons/InfoIcon/InfoIcon';
import CheckIcon from '@/components/icons/CheckIcon/CheckIcon';
import './Callout.scss';

// =================================================================
// CALLOUT — note, astuce ou mise en garde dans une page MDX
// =================================================================
// Primitive MDX du catalogue fermé (§7 de l'architecture de la refonte) : une ou deux
// phrases mises en exergue, jamais un paragraphe entier. Server Component, aucun état :
// tout le texte arrive en props ou en enfants, déjà dans la langue de la page.
//
// `role="note"` (contenu annexe à la page) et non `alert` : rien n'est urgent, le lecteur
// n'a pas à être interrompu. Le ton n'est pas porté par la seule couleur : chaque ton a son
// glyphe, et le titre, quand il y en a un, le nomme en toutes lettres.
//
// Sert aussi au chrome : <DocsPage> l'utilise pour le bandeau « pas encore traduit » (D8).

// Glyphe de chaque ton. InfoIcon dessine un « ! » cerclé : tel quel pour la mise en garde,
// retourné en « i » pour la note (cf. Callout.scss). L'astuce prend la coche.
const ICONS = {
    info: InfoIcon,
    tip: CheckIcon,
    warning: InfoIcon,
};

/**
 * Highlighted note, tip or warning inside a documentation page.
 *
 * @param {Object} props - Component props.
 * @param {('info'|'tip'|'warning')} [props.tone='info'] - Kind of message; drives the accent
 *   colour and the glyph. An unknown value falls back to `'info'`.
 * @param {string} [props.title] - Optional short heading, in the page's language.
 * @param {string} [props.className] - Extra class names for the root element.
 * @param {React.ReactNode} props.children - The message: one or two sentences.
 * @returns {JSX.Element} The rendered callout.
 */
const Callout = ({ tone = 'info', title, className, children }) => {
    // Un ton inconnu (faute de frappe dans un MDX) retombe sur la note plutôt que de
    // rendre un encadré sans couleur ni glyphe.
    const safeTone = ICONS[tone] ? tone : 'info';
    const Icon = ICONS[safeTone];

    return (
        <aside
            className={className ? `docs-callout ${className}` : 'docs-callout'}
            data-tone={safeTone}
            role="note"
        >
            {/* Bouts arrondis : sans eux, le point du glyphe (un trait de 0,01) ne se voit
                pas. Les icônes sont décoratives (aria-hidden) : le rôle et le titre portent
                le sens. */}
            <Icon className="docs-callout__icon" strokeLinecap="round" />

            <div className="docs-callout__content">
                {title && <p className="docs-callout__title">{title}</p>}
                <div className="docs-callout__body">{children}</div>
            </div>
        </aside>
    );
};

export default Callout;
