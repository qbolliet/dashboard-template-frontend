'use client';

import React, { useId } from 'react';
import './SunMoonIcon.scss';

/**
 * Animated sun and moon icon component.
 * Displays a sun/moon animation that follows the closest `data-theme` ancestor.
 *
 * L'état (soleil ou lune) ne dépend d'aucune prop ni d'aucun hook de thème : il est lu en
 * CSS depuis `--sun-moon-progress`, propriété héritée redéclarée sur chaque élément
 * `[data-theme]` (cf. _tokens.scss). L'icône suit donc le thème de son cadre d'aperçu, pas
 * celui de la page, dès le premier paint.
 *
 * @param {string} className - Additional CSS classes
 * @param {number} width - Icon width (default: 24)
 * @param {number} height - Icon height (default: 24)
 * @param {Object} props - Other props to pass to the SVG
 * @returns {JSX.Element} The rendered sun/moon icon SVG
 */
const SunMoonIcon = ({
    className = '',
    width = 24,
    height = 24,
    ...props
}) => {
    // Identifiant de masque UNIQUE par instance. Un `id="moon-mask"` en dur était
    // dupliqué dès qu'une page affichait plusieurs icônes : `url(#moon-mask)` résolvait
    // alors le PREMIER masque du document (celui du header de la page), et l'icône d'un
    // cadre d'aperçu prenait la forme dictée par le thème de la page. useId() est stable
    // entre le rendu serveur et l'hydratation.
    const maskId = `${useId()}moon-mask`;

    return (
        <svg
            className={`sun-and-moon ${className}`}
            aria-hidden="true"
            width={width}
            height={height}
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            {...props}
        >
            {/* Masque pour créer l'effet de croissant de lune */}
            <mask id={maskId}>
                <rect x="0" y="0" width="100%" height="100%" fill="white"/>
                <circle cx="24" cy="10" r="6" fill="black"/>
            </mask>

            {/* Cercle principal (soleil/lune) */}
            <circle
                className="sun"
                cx="12"
                cy="12"
                r="6"
                mask={`url(#${maskId})`}
                fill="currentColor"
            />

            {/* Rayons du soleil */}
            <g className="sun-beams" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="1" x2="12" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/>
                <line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
            </g>
        </svg>
    );
};

export default SunMoonIcon;
