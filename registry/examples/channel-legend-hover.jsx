'use client';

/**
 * Légende qui met une série en évidence
 *
 * `onHover` reçoit la clé survolée, puis `null` à la sortie. Rendez-la à `hovered` et à
 * votre dessin : les deux estompent les autres séries.
 *
 * @item channel-legend
 */

// Importation des modules
import { useState } from 'react';
import ChannelLegend from '@/components/legend/ChannelLegend/ChannelLegend';
import { PALETTE } from '@/utils/encoding/scales';

const SERIES = [
  { key: 'France', color: PALETTE[0], value: 2822 },
  { key: 'Allemagne', color: PALETTE[1], value: 4122 },
  { key: 'Italie', color: PALETTE[2], value: 2128 },
];

const MAX = Math.max(...SERIES.map((serie) => serie.value));

const ChannelLegendHover = () => {
  const [hovered, setHovered] = useState(null);

  return (
    <figure style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-xl)', margin: 0 }}>
      <svg viewBox="0 0 300 90" style={{ flex: 1 }} role="img" aria-label="PIB par pays">
        {SERIES.map((serie, index) => (
          <rect
            key={serie.key}
            x="0"
            y={index * 30 + 5}
            width={(serie.value / MAX) * 300}
            height="20"
            rx="3"
            fill={serie.color}
            opacity={hovered && hovered !== serie.key ? 0.25 : 1}
          />
        ))}
      </svg>
      <ChannelLegend
        groups={[{ channel: 'color', label: 'Pays', items: SERIES }]}
        hovered={hovered}
        onHover={setHovered}
      />
    </figure>
  );
};

export default ChannelLegendHover;
