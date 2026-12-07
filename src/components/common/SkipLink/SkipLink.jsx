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
 * @returns {React.ReactElement} The rendered component
 *
 * @example
 * <SkipLink href="#main-content">Passer la navigation</SkipLink>
 */
const SkipLink = ({ href, children, className = '', ...props }) => {
  /**
   * Gère le clic sur le skip link
   * Focus l'élément cible après le défilement
   */
  const handleClick = () => {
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
      className={`skip-link ${className}`.trim()}
      onClick={handleClick}
      {...props}
    >
      {children}
    </a>
  );
};

export default SkipLink;
