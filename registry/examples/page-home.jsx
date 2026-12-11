/**
 * Page d'accueil
 *
 * La page d'accueil du site de démonstration : un héro avec son bouton d'appel, puis une
 * section de cartes de lien vers les pages les plus consultées. Le gabarit `HomePage` du
 * site lit ces mêmes données dans `config/content/home.json` ; ici, elles sont écrites en
 * dur pour que l'exemple tienne en un fichier.
 *
 * @of pages
 * @item hero
 * @item link-cards-section
 * @asset /images/hero/hero-background.svg
 * @asset /images/cards/data-visualization.svg
 * @asset /images/cards/geometric-pattern.svg
 * @asset /images/cards/network-nodes.svg
 */

// Importation des modules
import Hero from '@/components/ui/Hero/Hero';
import LinkCardsSection from '@/components/ui/LinkCardsSection/LinkCardsSection';

// Héro : un titre, une phrase qui dit ce que le site contient, et UNE action principale.
const HERO = {
  title: "Comprendre l'économie française en un coup d'œil",
  description:
    'Comptes nationaux et finances publiques réunis dans un tableau de bord unique : parcourez les séries, filtrez-les selon vos critères et comparez-les sur un même graphique.',
  ctaButton: { text: 'Explorer le PIB', link: '#pib-france' },
  backgroundImage: '/images/hero/hero-background.svg',
};

// Cartes : une par destination. `id` sert de clé de liste, `link` de cible.
const CARDS = [
  {
    id: 'pib-france',
    image: '/images/cards/data-visualization.svg',
    title: 'PIB de la France',
    description: "L'évolution de la richesse produite, en graphique et en tableau, avec des filtres sur la période et les variables.",
    link: '#pib-france',
  },
  {
    id: 'consommation-france',
    image: '/images/cards/geometric-pattern.svg',
    title: 'Consommation des ménages',
    description: 'Les dépenses de consommation françaises, pour mesurer la demande intérieure et suivre son rythme.',
    link: '#consommation-france',
  },
  {
    id: 'pib-allemagne',
    image: '/images/cards/network-nodes.svg',
    title: "PIB de l'Allemagne",
    description: "La même série pour l'Allemagne, afin de situer la France par rapport à son premier partenaire commercial.",
    link: '#pib-allemagne',
  },
  {
    id: 'recettes-publiques',
    image: '/images/cards/geometric-pattern.svg',
    title: 'Recettes publiques',
    description: 'Impôts, cotisations et autres ressources des administrations publiques.',
    link: '#recettes-publiques',
  },
  {
    id: 'depenses-publiques',
    image: '/images/cards/data-visualization.svg',
    title: 'Dépenses publiques',
    description: "Où va l'argent public : l'ensemble des dépenses des administrations, année après année.",
    link: '#depenses-publiques',
  },
  {
    id: 'a-propos',
    image: '/images/cards/network-nodes.svg',
    title: 'À propos',
    description: 'Le projet, ses sources de données et la manière dont les séries sont construites.',
    link: '#a-propos',
  },
];

const PageHome = () => (
  // Pas de colonne bornée : le héro occupe toute la largeur, comme sur le site.
  <>
    <Hero
      title={HERO.title}
      description={HERO.description}
      ctaButton={HERO.ctaButton}
      backgroundImage={HERO.backgroundImage}
    />
    <LinkCardsSection
      title="Par où commencer ?"
      description="Les indicateurs les plus consultés, et les clés pour les lire"
      cards={CARDS}
      cardsPerRow={3}
    />
  </>
);

export default PageHome;
