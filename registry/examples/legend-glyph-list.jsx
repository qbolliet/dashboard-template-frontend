/**
 * Glyphes dans votre propre légende
 *
 * `LegendGlyph` dessine un seul échantillon. Placez-le dans le balisage de votre choix,
 * avec le texte à côté : le glyphe est ignoré des lecteurs d'écran.
 *
 * @item legend-glyph
 */

// Importation des modules
import LegendGlyph from '@/components/legend/LegendGlyph/LegendGlyph';
import { PALETTE } from '@/utils/encoding/scales';

const ENTRIES = [
  { text: 'Couleur', glyph: { type: 'color', color: PALETTE[0] } },
  { text: 'Trait pointillé', glyph: { type: 'style', color: PALETTE[1], dash: '6 4' } },
  { text: 'Hachures', glyph: { type: 'style', color: PALETTE[2], styleGlyph: 'hatch', hatch: 'diag' } },
  { text: 'Marqueur', glyph: { type: 'marker', color: PALETTE[3], marker: 'diamond' } },
  { text: 'Intervalle à 95 %', glyph: { type: 'ciband', color: PALETTE[6], ciMode: 'fill', opacity: 0.35 } },
  { text: 'Moustaches', glyph: { type: 'ciband', color: PALETTE[6], ciMode: 'whiskers', opacity: 0.9 } },
];

const LegendGlyphList = () => (
  <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))', gap: 'var(--spacing-md)', margin: 0, padding: 0, listStyle: 'none' }}>
    {ENTRIES.map(({ text, glyph }) => (
      <li key={text} style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
        <LegendGlyph {...glyph} />
        <span>{text}</span>
      </li>
    ))}
  </ul>
);

export default LegendGlyphList;
