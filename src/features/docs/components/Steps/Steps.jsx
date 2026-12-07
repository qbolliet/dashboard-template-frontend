// Importation des modules
import './Steps.scss';

// =================================================================
// STEPS — procédure numérotée dans une page MDX
// =================================================================
// Primitive MDX du catalogue fermé (§7 de l'architecture de la refonte), à utiliser avec
// <Step> : la charte rédactionnelle (§11.2) réserve une procédure à cette forme, plutôt
// qu'à une liste numérotée du Markdown, parce que chaque étape a un titre ET un corps
// (paragraphes, blocs de code).
//
// Server Component. La numérotation est un compteur CSS (Steps.scss) : la liste reste une
// vraie <ol>, que les lecteurs d'écran annoncent avec son nombre d'éléments.

/**
 * Numbered procedure made of `<Step>` children.
 *
 * @param {Object} props - Component props.
 * @param {React.ReactNode} props.children - The `<Step>` elements, in order.
 * @returns {JSX.Element} The rendered procedure.
 */
const Steps = ({ children }) => (
    // role="list" : `list-style: none` fait perdre à Safari (VoiceOver) la sémantique de
    // liste, que le rôle explicite rétablit.
    <ol className="docs-steps" role="list">{children}</ol>
);

export default Steps;
