/**
 * Appel à l'action circulaire
 *
 * `LargeButton` est un lien rond : son diamètre suit la longueur de `text`. Le halo
 * s'élargit au survol et au focus.
 *
 * @item large-button
 */

// Importation des modules
import LargeButton from '@/components/ui/LargeButton/LargeButton';

const LargeButtonBasic = () => (
  <p style={{ display: 'flex', justifyContent: 'center', padding: 'var(--spacing-2xl)' }}>
    <LargeButton href="#explorer" text="Explorer" />
  </p>
);

export default LargeButtonBasic;
