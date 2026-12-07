import React from 'react';
import VisuallyHidden from '../VisuallyHidden';

/**
 * Wraps an icon so screen readers get a text label, or nothing when it is decorative.
 *
 * @param {Object} props - Component props
 * @param {React.ReactNode|React.Component} props.icon - Icon component or element.
 * @param {string} [props.label] - Accessible text of the icon, expected unless `decorative`.
 * @param {boolean} [props.decorative=false] - Hides the icon from screen readers.
 * @param {string} [props.className] - Additional CSS classes.
 * @returns {React.ReactElement} The rendered component
 *
 * @example
 * // Icône avec label accessible
 * <AccessibleIcon icon={<ChevronIcon />} label="Ouvrir le menu" />
 *
 * // Icône décorative (pas besoin de label)
 * <AccessibleIcon icon={<DecorativeIcon />} decorative />
 *
 * // Avec composant icône
 * <AccessibleIcon icon={ChevronIcon} label="Suivant" />
 */
const AccessibleIcon = ({
  icon: Icon,
  label,
  decorative = false,
  className = '',
  ...props
}) => {
  // Si l'icône est purement décorative, on la masque aux screen readers
  if (decorative) {
    return (
      <span className={className} aria-hidden="true" {...props}>
        {typeof Icon === 'function' ? <Icon /> : Icon}
      </span>
    );
  }

  // Validation : label requis si non-décorative
  if (!label) {
    console.warn(
      'AccessibleIcon: A label is required when decorative is false. ' +
        'Either provide a label or set decorative={true}.'
    );
  }

  // Icône avec label accessible
  return (
    <span className={className} {...props}>
      {typeof Icon === 'function' ? <Icon /> : Icon}
      {label && <VisuallyHidden>{label}</VisuallyHidden>}
    </span>
  );
};

export default AccessibleIcon;
