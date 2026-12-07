/**
 * Section de cartes de lien
 *
 * Un tableau `cards` décrit les destinations : image, titre, description et lien. La
 * section ajoute son en-tête et répartit les cartes avec `cardsPerRow`.
 *
 * @item link-cards-section
 * @asset /images/cards/data-visualization.svg
 * @asset /images/cards/geometric-pattern.svg
 */

// Importation des modules
import LinkCardsSection from '@/components/ui/LinkCardsSection/LinkCardsSection';

const CARDS = [
  {
    id: 'comptes',
    image: '/images/cards/data-visualization.svg',
    title: 'Comptes nationaux',
    description: 'PIB, consommation et investissement, avec leurs séries trimestrielles.',
    link: '#comptes',
  },
  {
    id: 'finances',
    image: '/images/cards/geometric-pattern.svg',
    title: 'Finances publiques',
    description: 'Recettes, dépenses et solde des administrations publiques.',
    link: '#finances',
  },
];

const LinkCardsSectionBasic = () => (
  <LinkCardsSection
    title="Explorer les thèmes"
    description="Choisissez un domaine pour consulter ses indicateurs."
    cards={CARDS}
    cardsPerRow={2}
  />
);

export default LinkCardsSectionBasic;
