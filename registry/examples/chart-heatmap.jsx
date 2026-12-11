'use client';

/**
 * Heatmap — deux catégories croisées, une mesure en couleur
 *
 * `x` et `y` sont tous deux catégoriels (mois, pays) ; `z` colore chaque
 * case. `fill="fill"` peint des cases pleines (l'alternative `"line"` ne
 * trace que leurs contours). Sur un croisement x/y, la normalisation ne peut
 * pas ancrer un seul point de l'axe : elle prend un réticule `{ x, y }`
 * déplaçable sur la grille plutôt qu'une valeur scalaire.
 *
 * @item chart
 */

// Importation des modules
import { Chart, ChartsFeatures as F } from '@/features/chart';
import { makeHeatmapData } from '@/features/chart/sources/demoData';

const rows = makeHeatmapData();

// Barre d'outils dans la langue de la page : les outils prennent leur libellé dans
// l'espace `chart` du dictionnaire, et retombent sur l'anglais sans lui. Appelée dans le
// rendu, elle garde une identité stable tant que le dictionnaire ne change pas (le React
// Compiler la mémoïse), ce que demande la prop `toolbar` de <Chart>.
const toolbarFor = (chartLabels) => [
  F.normalize({ value: { x: 'Juin', y: 'France' }, draggable: true, color: '#7C4DBE', dash: '5 4', label: '100' }),
  F.zoom({ label: chartLabels?.wheelZoom }),
  F.minimaps({ label: chartLabels?.showMinimaps }),
];

const ChartHeatmap = ({ locale, dictionary } = {}) => (
  <Chart
    locale={locale}
    uiLabels={dictionary?.chart}
    data={rows}
    x="Mois"
    y="Pays"
    z="Inflation"
    fill="fill"
    format={{ z: '.2f' }}
    labels={{ x: 'Mois', y: 'Pays', z: 'Inflation (%)' }}
    title="Inflation mensuelle par pays"
    toolbar={toolbarFor(dictionary?.chart)}
    height={460}
  />
);

export default ChartHeatmap;
