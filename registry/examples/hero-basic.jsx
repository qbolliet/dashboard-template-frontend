/**
 * Bandeau d'accueil
 *
 * Le héro d'une page d'accueil : titre, accroche, bouton et image de fond servie depuis
 * `public/`. `--hero-min-height` ramène ici sa hauteur à celle de l'aperçu.
 *
 * @item hero
 * @asset /images/hero/hero-background.svg
 */

// Importation des modules
import Hero from '@/components/ui/Hero/Hero';

const HeroBasic = () => (
  // Retirez ce conteneur pour que le héro occupe la hauteur de la fenêtre.
  <div style={{ '--hero-min-height': '22rem' }}>
    <Hero
      title="Prévisions économiques"
      description="Les modèles, leurs résultats et leurs intervalles de confiance au même endroit."
      ctaButton={{ text: 'Découvrir', link: '#decouvrir' }}
      backgroundImage="/images/hero/hero-background.svg"
    />
  </div>
);

export default HeroBasic;
