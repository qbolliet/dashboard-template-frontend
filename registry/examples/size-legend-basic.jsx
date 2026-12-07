'use client';

/**
 * Légende de taille d'un nuage de bulles
 *
 * `zMax` et `rMax` reprennent l'échelle des bulles : l'aire de chaque cercle de référence
 * est proportionnelle à sa valeur. `formatValue` met les valeurs en forme.
 *
 * @item size-legend
 */

// Importation des modules
import SizeLegend from '@/components/legend/SizeLegend/SizeLegend';

const BUBBLES = [
  { name: 'Allemagne', value: 84 },
  { name: 'France', value: 68 },
  { name: 'Belgique', value: 12 },
];

const Z_MAX = 84;
const R_MAX = 32;

// Même règle que la légende : l'aire, et non le rayon, suit la valeur.
const radiusOf = (value) => R_MAX * Math.sqrt(value / Z_MAX);

const SizeLegendBasic = () => (
  <figure style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--spacing-3xl)', margin: 0 }}>
    <svg width="220" height="80" role="img" aria-label="Population par pays">
      {BUBBLES.map((bubble, index) => (
        <circle
          key={bubble.name}
          cx={40 + index * 70}
          cy="40"
          r={radiusOf(bubble.value)}
          fill="hsl(var(--color-primary) / 0.5)"
        />
      ))}
    </svg>
    <SizeLegend zMax={Z_MAX} rMax={R_MAX} label="Population" formatValue={(value) => `${value} M`} />
  </figure>
);

export default SizeLegendBasic;
