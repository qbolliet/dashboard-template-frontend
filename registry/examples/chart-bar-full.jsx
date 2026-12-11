'use client';

/**
 * Barres verticales — trois canaux hue + intervalles + normalisation
 *
 * `hue` prend ses trois colonnes : Année → couleur, Scénario → hachures,
 * Méthode → marqueur. La barre d'outils ajoute un intervalle de confiance
 * (bandes ±1/±2 issues d'un jeu séparé aligné sur Secteur × Année) et une
 * normalisation qui rebase toutes les barres sur le secteur « Industrie ».
 *
 * @item chart
 */

// Importation des modules
import { Chart, ChartsFeatures as F } from '@/features/chart';
import { makeBarData, makeBarCI } from '@/features/chart/sources/demoData';

// Jeu complet (non filtré) : les trois hues n'ont de sens que si les quatre
// dimensions (Secteur, Année, Scénario, Méthode) sont toutes représentées.
const rows = makeBarData();
// Bornes d'IC alignées sur (Secteur, Année) — indépendantes de Scénario/Méthode.
const ci = makeBarCI();

// Barre d'outils dans la langue de la page : les outils prennent leur libellé dans
// l'espace `chart` du dictionnaire, et retombent sur l'anglais sans lui. Appelée dans le
// rendu, elle garde une identité stable tant que le dictionnaire ne change pas (le React
// Compiler la mémoïse), ce que demande la prop `toolbar` de <Chart>.
const toolbarFor = (chartLabels) => [
  F.confidenceInterval({
    data: ci, below: ['lo1', 'lo2'], above: ['hi1', 'hi2'], fill: 'line',
    label: chartLabels?.confidenceIntervals,
    labels: { legend: chartLabels?.interval, bands: ['±1', '±2'] },
  }),
  F.normalize({ value: 'Industrie', draggable: true, color: '#7C4DBE', dash: '5 4', label: '100' }),
  F.zoom({ label: chartLabels?.wheelZoom }),
  F.minimaps({ label: chartLabels?.showMinimaps }),
];

const ChartBarFull = ({ locale, dictionary } = {}) => (
  <Chart
    locale={locale}
    uiLabels={dictionary?.chart}
    data={rows}
    x="Secteur"
    y="ValeurAjoutée"
    hue={['Année', 'Scénario', 'Méthode']}
    format={{ y: '.3~s' }}
    maxLabelLength={{ x: 14 }}
    labels={{ x: 'Secteur (NAF A06)', y: 'Valeur ajoutée (Md€)', color: 'Année', style: 'Scénario', marker: 'Méthode' }}
    title="Valeur ajoutée brute par secteur"
    toolbar={toolbarFor(dictionary?.chart)}
    height={440}
  />
);

export default ChartBarFull;
