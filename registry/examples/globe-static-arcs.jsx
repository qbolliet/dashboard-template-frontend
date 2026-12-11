'use client';

/**
 * Flux figés, tooltips désactivées
 *
 * Les flux démarrent figés par défaut (trait plein, sans comète) : le bouton
 * `arcsDynamic` de la toolbar les anime. `defaults={{ tooltips: false }}` démarre sans
 * infobulle au survol. Toolbar complète : l'autre dépendance croisée se vérifie en
 * masquant les flux, qui grise alors en retour le bouton `arcsDynamic` — plus rien
 * à animer.
 *
 * @item globe
 */

// Importation des modules
import { Globe } from '@/features/globe';
import { GLOBE_POINTS, GLOBE_ARCS, demoPointIcon } from '@/features/globe/sources/demoData';

const GlobeStaticArcs = ({ locale, dictionary } = {}) => (
  <Globe
    locale={locale}
    uiLabels={dictionary?.globe}
    points={{ data: GLOBE_POINTS, icon: demoPointIcon }}
    arcs={{ data: GLOBE_ARCS, z: 'volume' }}
    defaults={{ tooltips: false }}
    height={440}
  />
);

export default GlobeStaticArcs;
