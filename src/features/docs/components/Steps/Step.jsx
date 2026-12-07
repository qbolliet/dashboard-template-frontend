// Importation des modules
import './Steps.scss';

// =================================================================
// STEP — une étape d'une procédure <Steps>
// =================================================================
// Server Component. Le titre est un paragraphe mis en forme et non un <h3> : un titre
// rendu ici n'aurait ni ancre ni entrée dans le sommaire (qui ne lit que les titres du
// Markdown), et la page aurait des titres que sa navigation ignore.

/**
 * One step of a `<Steps>` procedure.
 *
 * @param {Object} props - Component props.
 * @param {string} props.title - Short title of the step, in the page's language.
 * @param {React.ReactNode} [props.children] - Body of the step: text, lists, code blocks.
 * @returns {JSX.Element} The rendered step.
 */
const Step = ({ title, children }) => (
    <li className="docs-steps__step">
        <p className="docs-steps__title">{title}</p>
        {children && <div className="docs-steps__body">{children}</div>}
    </li>
);

export default Step;
