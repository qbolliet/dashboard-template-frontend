// Importation des modules
import './CardLinks.scss';

// =================================================================
// CARD LINKS — grille de liens vers d'autres pages
// =================================================================
// Primitive MDX du catalogue fermé (§7 de l'architecture de la refonte), à utiliser avec
// <CardLink> : la page d'accueil et les vues d'ensemble orientent le lecteur vers les pages
// qui détaillent. Modèle : `.ds-index-grid` / `.ds-index-card` de
// design-system/project/styles/ds.css.
//
// Server Component. Une liste (<ul>) et non une suite de <div> : un lecteur d'écran annonce
// combien de destinations la grille propose.

/**
 * Grid of links to other documentation pages, made of `<CardLink>` children.
 *
 * @param {Object} props - Component props.
 * @param {React.ReactNode} props.children - The `<CardLink>` elements.
 * @returns {JSX.Element} The rendered grid.
 */
const CardLinks = ({ children }) => (
    // role="list" : `list-style: none` fait perdre à Safari (VoiceOver) la sémantique de
    // liste, que le rôle explicite rétablit.
    <ul className="docs-card-links" role="list">{children}</ul>
);

export default CardLinks;
