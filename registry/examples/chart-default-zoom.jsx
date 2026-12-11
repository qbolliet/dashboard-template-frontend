'use client';

/**
 * Zoom initial — les dernières observations d'abord
 *
 * `defaultZoom={{ x: { last: 5 } }}` ouvre la courbe sur ses 5 dernières dates : la
 * mini-vue montre toute la série avec la fenêtre déjà posée, et l'axe des valeurs se cale
 * sur les points visibles. Le brush, la molette et le bouton de réinitialisation restent
 * disponibles ; la réinitialisation revient à la série COMPLÈTE. Une fenêtre peut aussi
 * s'écrire en valeurs, `{ x: ['2024-01-01', '2024-06-30'] }`, ou par le début,
 * `{ x: { first: 12 } }`. Si les données arrivent plus tard (chargement API), le zoom
 * s'applique à leur arrivée.
 *
 * @item chart
 */

// Importation des modules
import { Chart, ChartsFeatures as F } from '@/features/chart';

// Barre d'outils dans la langue de la page : les outils prennent leur libellé dans
// l'espace `chart` du dictionnaire, et retombent sur l'anglais sans lui. Appelée dans le
// rendu, elle garde une identité stable tant que le dictionnaire ne change pas (le React
// Compiler la mémoïse), ce que demande la prop `toolbar` de <Chart>.
const toolbarFor = (chartLabels) => [
  F.zoom({ label: chartLabels?.wheelZoom }),
  F.minimaps({ label: chartLabels?.showMinimaps }),
];

// Jeu fictif : indice mensuel sur deux ans, dates en chaînes ISO.
const rows = Array.from({ length: 24 }, (_, i) => ({
  mois: new Date(Date.UTC(2023, i, 1)).toISOString().slice(0, 10),
  indice: Math.round(100 + i * 1.8 + 6 * Math.sin(i / 2)),
}));

const ChartDefaultZoom = ({ locale, dictionary } = {}) => (
  <Chart
    locale={locale}
    uiLabels={dictionary?.chart}
    data={rows}
    x="mois"
    y="indice"
    labels={{ x: 'Mois', y: 'Indice' }}
    toolbar={toolbarFor(dictionary?.chart)}
    defaultZoom={{ x: { last: 5 } }}
    title="Les 5 derniers mois"
    height={360}
  />
);

export default ChartDefaultZoom;
