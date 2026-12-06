// Importation des modules
import './DocsFallbackNotice.scss';

// =================================================================
// DOCS FALLBACK NOTICE — « Pas encore traduit »
// =================================================================
// Bandeau affiché en tête d'une page servie dans la langue de référence faute de
// traduction (repli D8). Server Component, aucun état : le texte arrive en props, déjà
// dans la langue de la page.
//
// Rendu MINIMAL et provisoire : il sera remplacé par la primitive <Callout> de la doc
// quand elle existera. `role="note"` (contenu annexe à la page) et non `alert` : rien
// n'est urgent, le lecteur n'a pas à être interrompu.

/**
 * Notice telling the reader that the page is shown in another language.
 *
 * @param {Object} props - Component props.
 * @param {string} props.title - Short heading of the notice.
 * @param {React.ReactNode} props.children - One-sentence explanation.
 * @returns {JSX.Element} The rendered notice.
 */
const DocsFallbackNotice = ({ title, children }) => (
    <aside className="docs-fallback" role="note">
        <p className="docs-fallback__title">{title}</p>
        <p className="docs-fallback__body">{children}</p>
    </aside>
);

export default DocsFallbackNotice;
