/**
 * Ouverture d'une rubrique
 *
 * Sans `backgroundImage`, le héro garde son fond uni. Une hauteur réduite par
 * `--hero-min-height` laisse le contenu de la rubrique visible dès l'arrivée.
 *
 * @item hero
 */

// Importation des modules
import Hero from '@/components/ui/Hero/Hero';

const HeroSection = () => (
  <div style={{ '--hero-min-height': '14rem' }}>
    <Hero
      title="Finances publiques"
      description="Recettes, dépenses et solde des administrations, année après année."
      ctaButton={{ text: 'Voir', link: '#voir' }}
    />
  </div>
);

export default HeroSection;
