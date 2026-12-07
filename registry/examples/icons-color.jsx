/**
 * Couleur et taille héritées du texte
 *
 * Les icônes se dessinent avec `currentColor` : la propriété CSS `color` du parent les
 * teinte. `width` et `height` fixent leur taille.
 *
 * @item icons
 */

// Importation des modules
import { BellIcon, ChartIcon, UsersIcon } from '@/components/icons';

const TONES = [
  { token: '--color-text-primary', size: 16 },
  { token: '--color-primary', size: 24 },
  { token: '--color-success-500', size: 32 },
];

const IconsColor = () => (
  <p style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 'var(--spacing-3xl)' }}>
    {TONES.map(({ token, size }) => (
      <span key={token} style={{ display: 'flex', gap: 'var(--spacing-md)', color: `hsl(var(${token}))` }}>
        <BellIcon width={size} height={size} />
        <ChartIcon width={size} height={size} />
        <UsersIcon width={size} height={size} />
      </span>
    ))}
  </p>
);

export default IconsColor;
