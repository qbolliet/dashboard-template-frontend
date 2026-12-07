/**
 * Icône porteuse de sens ou décorative
 *
 * Avec `label`, l'icône du premier bouton a un intitulé. Avec `decorative`, celle du
 * second est ignorée, car le texte visible dit déjà tout.
 *
 * @item accessible-icon
 * @item icons
 */

// Importation des modules
import AccessibleIcon from '@/components/common/AccessibleIcon/AccessibleIcon';
import { BellIcon, DownloadIcon } from '@/components/icons';

// Cadre minimal : sans lui, le preflight CSS rendrait les boutons comme du texte.
const BUTTON_STYLE = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 'var(--spacing-sm)',
  border: '1px solid hsl(var(--color-border))',
  borderRadius: 'var(--border-radius-md)',
  padding: 'var(--spacing-xs) var(--spacing-md)',
};

const AccessibleIconBasic = () => (
  <p style={{ display: 'flex', justifyContent: 'center', gap: 'var(--spacing-md)' }}>
    <button type="button" style={BUTTON_STYLE}>
      <AccessibleIcon icon={<BellIcon />} label="Notifications" />
    </button>
    <button type="button" style={BUTTON_STYLE}>
      <AccessibleIcon icon={<DownloadIcon />} decorative />
      Télécharger
    </button>
  </p>
);

export default AccessibleIconBasic;
