'use client';

/**
 * Bulle de données ancrée à un point
 *
 * `DataTooltip` affiche le modèle que vous lui passez : un titre, un glyphe de série et
 * des lignes libellé et valeur. `position` l'ancre dans le premier parent positionné.
 * L'exemple la montre au survol et au focus de chaque pays.
 *
 * @item data-tooltip
 */

// Importation des modules
import { useState } from 'react';
import DataTooltip from '@/components/tooltip/DataTooltip/DataTooltip';

const SERIES = [
  { country: 'France', gdp: '103,4' },
  { country: 'Allemagne', gdp: '112,2' },
  { country: 'Italie', gdp: '101,2' },
];

// Cadre minimal : sans lui, le preflight CSS rendrait les boutons comme du texte.
const BUTTON_STYLE = {
  border: '1px solid hsl(var(--color-border))',
  borderRadius: 'var(--border-radius-md)',
  padding: 'var(--spacing-xs) var(--spacing-md)',
};

const DataTooltipBasic = () => {
  // { model, position } de l'élément survolé, ou null.
  const [hovered, setHovered] = useState(null);

  const show = (row) => (event) => {
    const target = event.currentTarget;
    setHovered({
      model: {
        title: row.country,
        subtitle: 'T2 2024',
        glyphSpec: { kind: 'bar', color: 'hsl(var(--color-primary))' },
        valueRows: [{ label: 'PIB (indice)', value: row.gdp }],
      },
      // Coordonnées relatives au parent positionné : sous le bouton.
      position: { x: target.offsetLeft, y: target.offsetTop + target.offsetHeight + 8, flipX: false, flipY: false },
    });
  };
  const hide = () => setHovered(null);

  return (
    <div style={{ position: 'relative', minHeight: '9rem', display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-md)' }}>
      {SERIES.map((row) => (
        <button
          key={row.country}
          type="button"
          style={BUTTON_STYLE}
          onMouseEnter={show(row)}
          onMouseLeave={hide}
          onFocus={show(row)}
          onBlur={hide}>
          {row.country}
        </button>
      ))}
      {hovered && <DataTooltip model={hovered.model} position={hovered.position} />}
    </div>
  );
};

export default DataTooltipBasic;
