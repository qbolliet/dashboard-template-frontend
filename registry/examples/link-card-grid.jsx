/**
 * Cartes de lien dans votre grille
 *
 * `LinkCard` s'utilise seule. Ici, `CardGrid` en mode `auto` place autant de cartes par
 * ligne que la largeur le permet, sans l'en-tête ni le fond d'une section.
 *
 * @item link-card
 * @item card-grid
 * @asset /images/cards/network-nodes.svg
 * @asset /images/cards/geometric-pattern.svg
 */

// Importation des modules
import CardGrid from '@/components/ui/CardGrid/CardGrid';
import LinkCard from '@/components/ui/LinkCard/LinkCard';

const LinkCardGrid = () => (
  <CardGrid auto minWidth="14rem">
    <LinkCard
      image="/images/cards/network-nodes.svg"
      title="Méthodologie"
      description="Les sources des données et la construction des séries."
      link="#methodologie"
    />
    <LinkCard
      image="/images/cards/geometric-pattern.svg"
      title="Téléchargements"
      description="Les séries complètes, au format CSV ou Parquet."
      link="#telechargements"
    />
  </CardGrid>
);

export default LinkCardGrid;
