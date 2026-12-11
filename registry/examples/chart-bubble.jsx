'use client';

/**
 * Bulles — la 3e dimension en taille plutôt qu'en densité
 *
 * `zMark="bubble"` remplace heatmap, violon et densité par un marqueur par
 * observation, centré en (x, y), dont l'AIRE est proportionnelle à `z` (z ≤ 0
 * n'est pas dessiné). Les trois cas : deux catégories (une bulle par cellule),
 * une catégorie et un nombre (séries décalées dans la bande par le canal
 * couleur), deux nombres (nuage, survol au plus proche). Une légende de taille
 * rejoint celle des canaux ; zoomer déplace les bulles sans les redimensionner.
 *
 * @item chart
 */

// Importation des modules
import { Chart, ChartsFeatures as F } from '@/features/chart';
import {
  makeHeatmapData, makeViolinData, makeDensityData,
} from '@/features/chart/sources/demoData';

// Jeux réduits à quelques dizaines d'observations : au-delà, des bulles se masquent
// (c'est alors le rôle de zMark="density").
const grid = makeHeatmapData().filter((r) => ['Jan', 'Avr', 'Juil', 'Oct'].includes(r.Mois));
const models = makeViolinData()
  .filter((r) => r.Optimiseur === 'Adam' && r.Init === 'Xavier')
  .filter((_, i) => i % 8 === 0);
const cloud = makeDensityData().slice(0, 120);

// Barre d'outils dans la langue de la page : les outils prennent leur libellé dans
// l'espace `chart` du dictionnaire, et retombent sur l'anglais sans lui. Appelée dans le
// rendu, elle garde une identité stable tant que le dictionnaire ne change pas (le React
// Compiler la mémoïse), ce que demande la prop `toolbar` de <Chart>.
const toolbarFor = (chartLabels) => [
  F.zoom({ label: chartLabels?.wheelZoom }),
  F.minimaps({ label: chartLabels?.showMinimaps }),
];

const ChartBubble = ({ locale, dictionary } = {}) => (
  <>
    <Chart
      locale={locale}
      uiLabels={dictionary?.chart}
      data={grid}
      x="Mois"
      y="Pays"
      z="Inflation"
      zMark="bubble"
      fill="fill"
      format={{ z: '.1f' }}
      labels={{ x: 'Mois', y: 'Pays', z: 'Inflation (%)' }}
      title="Catégorie × catégorie : une bulle par cellule"
      toolbar={toolbarFor(dictionary?.chart)}
      height={420}
    />
    <Chart
      locale={locale}
      uiLabels={dictionary?.chart}
      data={models}
      x="Modèle"
      y="RMSE"
      z="Échantillon"
      zMark="bubble"
      hue="Jeu"
      fill="fill"
      format={{ y: '.2f', z: ',.0f' }}
      labels={{ x: 'Modèle', y: 'RMSE', z: 'Taille d’échantillon', color: 'Jeu' }}
      title="Catégorie × nombre : séries décalées dans la bande"
      toolbar={toolbarFor(dictionary?.chart)}
      height={420}
    />
    <Chart
      locale={locale}
      uiLabels={dictionary?.chart}
      data={cloud}
      x="ChômageTaux"
      y="EmploiTaux"
      z="Densité"
      zMark="bubble"
      hue={['Type', 'Source']}
      fill="line"
      format={{ x: '.0f', y: '.0f', z: '.0f' }}
      labels={{
        x: 'Taux de chômage (%)', y: "Taux d'emploi (%)", z: 'Densité', color: 'Type', style: 'Source',
      }}
      title="Nombre × nombre : contours pointillés par source"
      toolbar={toolbarFor(dictionary?.chart)}
      height={460}
    />
  </>
);

export default ChartBubble;
