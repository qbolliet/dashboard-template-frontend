'use client';

/**
 * Courbes par canal `hue`
 *
 * `hue` accepte jusqu'à trois colonnes, affectées dans l'ordre à la couleur,
 * au style de trait puis au marqueur. Chaque canal reçoit sa propre légende,
 * nommée par `labels`.
 *
 * @item chart
 */

// Importation des modules
import { Chart, ChartsFeatures as F } from '@/features/chart';
import { makeLineByHue } from '@/features/chart/sources/demoData';

const rows = makeLineByHue()[2];

// Barre d'outils dans la langue de la page : les outils prennent leur libellé dans
// l'espace `chart` du dictionnaire, et retombent sur l'anglais sans lui. Appelée dans le
// rendu, elle garde une identité stable tant que le dictionnaire ne change pas (le React
// Compiler la mémoïse), ce que demande la prop `toolbar` de <Chart>.
const toolbarFor = (chartLabels) => [
  F.zoom({ label: chartLabels?.wheelZoom }),
  F.minimaps({ label: chartLabels?.showMinimaps }),
];

const ChartHue = ({ locale, dictionary } = {}) => (
  <Chart
    locale={locale}
    uiLabels={dictionary?.chart}
    data={rows}
    x="Date"
    y="PIB"
    hue={['Country', 'CrossVal']}
    format={{ x: '%Y-%m', y: '.3~f' }}
    labels={{
      x: 'Date',
      y: 'PIB (indice 2020 = 100)',
      color: 'Pays',
      style: 'Entraînement',
    }}
    title="PIB mensuel — Pays × Entraînement"
    toolbar={toolbarFor(dictionary?.chart)}
    height={460}
  />
);

export default ChartHue;
