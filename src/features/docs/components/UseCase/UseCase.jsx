// Importation des modules
import { slugify } from '@/utils/format/slugify';
import ComponentPreview from '../ComponentPreview/ComponentPreview';
import './UseCase.scss';

// =================================================================
// USE CASE — un paramétrage saillant, relié à un usage concret
// =================================================================
// Server Component. Section « Usages » des pages Composants et Features (§8.1, bloc 4, de
// DOCS_REFONTE_ARCHITECTURE.md) : un titre qui nomme l'usage (« Afficher une évolution sur
// un an »), une ou deux phrases qui disent quel réglage le sert, puis l'exemple du registry
// qui le montre (<ComponentPreview> : aperçu figé + code réel de registry/examples/).
//
// LE TITRE EST UN h3 DU SOMMAIRE. scripts/lib/docsIndex.js relève le `title` de chaque
// <UseCase> comme un `###`, et l'id posé ici vient du MÊME `slugify` : l'entrée du
// sommaire et le lien `#ancre` d'une autre page tombent donc sur ce titre. Changer l'un
// sans l'autre casserait la navigation en silence.
//
// Le <section> est étiqueté par son titre (aria-labelledby) : un lecteur d'écran qui liste
// les régions de la page y lit le nom de l'usage.

/**
 * Named use case: heading, short text, then the registry example that shows it.
 *
 * @param {Object} props - Component props.
 * @param {string} props.title - Use-case heading, rendered as an h3 listed in the table of contents.
 * @param {string} props.example - Registry example name, e.g. `'stat-card-grid'`.
 * @param {React.ReactNode} [props.children] - One or two sentences linking a setting to the use.
 * @returns {JSX.Element} The rendered use case.
 */
const UseCase = ({ title, example, children }) => {
    const id = slugify(title);

    return (
        <section className="docs-use-case" aria-labelledby={id}>
            <h3 id={id} className="docs-use-case__title">{title}</h3>
            {children && <div className="docs-use-case__body">{children}</div>}
            <ComponentPreview name={example} />
        </section>
    );
};

export default UseCase;
