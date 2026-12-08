// Importation des modules
import './Foundations.scss';

// =================================================================
// TYPE IN CONTEXT — la hiérarchie typographique d'une page, en un bloc
// =================================================================
// Server Component. Surtitre, titre, chapeau, intertitre et corps : chaque niveau prend un
// token de l'échelle (Foundations.scss, section TYPE IN CONTEXT). Aucun vrai titre <h1> ou
// <h3> : la page qui l'affiche a déjà les siens, et ce bloc n'est qu'une démonstration.

/**
 * Sample page header showing the type hierarchy in use.
 *
 * @param {Object} props - Component props.
 * @param {string} props.eyebrow - Short overline above the title.
 * @param {string} props.title - Page title.
 * @param {string} props.lede - Introductory paragraph.
 * @param {string} props.heading - Section heading.
 * @param {string} props.body - Body paragraph.
 * @returns {JSX.Element} The rendered sample.
 */
const TypeInContext = ({ eyebrow, title, lede, heading, body }) => (
    <div className="docs-foundation-card docs-foundation-context">
        <p className="docs-foundation-context__eyebrow">{eyebrow}</p>
        <p className="docs-foundation-context__title">{title}</p>
        <p className="docs-foundation-context__lede">{lede}</p>
        <p className="docs-foundation-context__heading">{heading}</p>
        <p className="docs-foundation-context__body">{body}</p>
    </div>
);

export default TypeInContext;
