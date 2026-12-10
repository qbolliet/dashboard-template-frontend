'use client';

import React from 'react';
import './SkipLink.scss';

/**
 * Link letting keyboard users jump over the navigation straight to the main content.
 *
 * Hidden off-screen until it receives focus.
 *
 * @param {Object} props - Component props
 * @param {string} props.href - Selector of the target element, e.g. `'#main-content'`.
 * @param {React.ReactNode} props.children - Link text.
 * @param {string} [props.className] - Additional CSS classes.
 * @param {function(React.MouseEvent): void} [props.onClick] - Called first; calling
 *   `event.preventDefault()` skips the focus move.
 * @returns {React.ReactElement} The rendered component
 *
 * @example
 * <SkipLink href="#main-content">Passer la navigation</SkipLink>
 */
const SkipLink = ({ href, children, className = '', onClick, ...props }) => {
  /**
   * Gère le clic sur le skip link
   * Focus l'élément cible après le défilement
   */
  const handleClick = (event) => {
    // Le gestionnaire de l'appelant passe d'abord ; preventDefault() de sa part
    // désactive le déplacement du focus.
    onClick?.(event);
    if (event.defaultPrevented) return;
    // Laisse le comportement par défaut (scroll) se produire
    // puis focus l'élément cible
    setTimeout(() => {
      const targetElement = document.querySelector(href);
      if (targetElement) {
        // Assure que l'élément peut recevoir le focus
        if (!targetElement.hasAttribute('tabindex')) {
          targetElement.setAttribute('tabindex', '-1');
        }
        targetElement.focus();
      }
    }, 100);
  };

  return (
    <a
      href={href}
      {...props}
      className={`skip-link ${className}`.trim()}
      onClick={handleClick}
    >
      {children}
    </a>
  );
};

export default SkipLink;
