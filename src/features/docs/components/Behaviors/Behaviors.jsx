// Importation des modules
import './Behaviors.scss';

// =================================================================
// BEHAVIORS — grille des comportements clés d'un composant
// =================================================================
// Server Component. Section « Comportements » des pages Composants et Features (§8.1,
// bloc 3, de DOCS_REFONTE_ARCHITECTURE.md) : 2 à 8 cartes <Behavior>, chacune un titre
// court et une ou deux phrases. Modèle : `.feat-grid` de design-system/project/ds/tables.html.
//
// Une liste (<ul>) et non une suite de <div> : un lecteur d'écran annonce « liste,
// 8 éléments », ce qui dit d'emblée l'ampleur de la section.

/**
 * Grid of key-behavior cards.
 *
 * @param {Object} props - Component props.
 * @param {React.ReactNode} props.children - `<Behavior>` cards.
 * @returns {JSX.Element} The rendered grid.
 */
const Behaviors = ({ children }) => (
    // role="list" explicite : `list-style: none` retire la sémantique de liste sous
    // VoiceOver/Safari (même précaution que CardGrid).
    <ul className="docs-behaviors" role="list">
        {children}
    </ul>
);

export default Behaviors;
