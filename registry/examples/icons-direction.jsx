/**
 * Icônes orientables
 *
 * `ChevronIcon` et `TrendArrowIcon` prennent une prop `direction` : un seul composant
 * couvre toutes les orientations.
 *
 * @item icons
 */

// Importation des modules
import { ChevronIcon, TrendArrowIcon } from '@/components/icons';

const ROW = { display: 'flex', justifyContent: 'center', gap: 'var(--spacing-xl)' };

const IconsDirection = () => (
  <>
    <p style={ROW}>
      {['up', 'right', 'down', 'left'].map((direction) => (
        <ChevronIcon key={direction} direction={direction} width={24} height={24} />
      ))}
    </p>
    <p style={ROW}>
      {['up', 'flat', 'down'].map((direction) => (
        <TrendArrowIcon key={direction} direction={direction} width={24} height={24} />
      ))}
    </p>
  </>
);

export default IconsDirection;
