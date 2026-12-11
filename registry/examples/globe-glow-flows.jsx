'use client';

/**
 * Flux décoratifs
 *
 * `arcs.mark="glow"` dessine des flux fins et lumineux, en fusion additive : leur
 * luminosité croît de l'origine vers la destination, et `arcs.z` règle leur éclat
 * plutôt que leur épaisseur. Animés dès le montage (`defaults.arcsDynamic`), une
 * comète parcourt chaque flux. Pour une page d'accueil ou une illustration, quand
 * la lecture précise des flux importe moins que l'ambiance.
 *
 * @item globe
 */

// Importation des modules
import { Globe } from '@/features/globe';
import { GLOBE_POINTS, GLOBE_ARCS, demoPointIcon } from '@/features/globe/sources/demoData';

const GlobeGlowFlows = ({ locale, dictionary } = {}) => (
  <Globe
    locale={locale}
    uiLabels={dictionary?.globe}
    points={{ data: GLOBE_POINTS, icon: demoPointIcon }}
    arcs={{ data: GLOBE_ARCS, mark: 'glow', z: 'volume' }}
    defaults={{ arcsDynamic: true }}
    height={420}
  />
);

export default GlobeGlowFlows;
