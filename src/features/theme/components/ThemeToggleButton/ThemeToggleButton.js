'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTheme } from '@/features/theme/hooks/useTheme';
import SunMoonIcon from '@/components/icons/SunMoonIcon/SunMoonIcon';
import { mergeLabels } from '@/utils/i18n/mergeLabels';
import { interpolate } from '@/utils/i18n/interpolate';
import './ThemeToggleButton.scss';

// Abonnement vide : l'état d'hydratation ne change qu'une fois (au montage client).
const emptySubscribe = () => () => {};

// =================================================================
// LIBELLÉS — défauts français, surchargeables par la prop `labels`
// =================================================================
// Ce bouton exposait AVANT P5.4 un `title` et un `aria-label` en ANGLAIS et un texte
// `sr-only` en FRANÇAIS : un lecteur d'écran annonçait les deux langues à la suite, avec
// en prime la ponctuation française (« Current theme : ») dans la phrase anglaise. Les
// trois libellés parlent désormais la même langue, et c'est le dictionnaire qui la
// choisit.
const DEFAULT_LABELS = {
    light: 'clair',
    dark: 'sombre',
    toggle: 'Basculer entre thème clair et sombre',
    switchTo: 'Passer au thème {next}',
    current: 'Changer de thème. Thème actuel : {current}. Activer le thème {next}.',
};

/**
 * Theme toggle button component for switching between light/dark themes.
 * Displays a sun/moon animation and handles theme transitions.
 *
 * @param {Object} [props] - Component props.
 * @param {Object} [props.labels] - Wording overrides, merged over the French defaults.
 *   Keys: `light`, `dark` (theme names, interpolated into the two sentences), `toggle`,
 *   `switchTo`, `current`.
 * @returns {JSX.Element} The rendered theme toggle button component
 */
const ThemeToggleButton = ({ labels: labelOverrides }) => {
    const labels = mergeLabels(DEFAULT_LABELS, labelOverrides);
    // Récupération des fonctions et état du thème
    const { theme, toggleTheme } = useTheme();

    // Indicateur visuel de transition local au bouton (n'est plus dans le contexte partagé :
    // seul ce bouton l'affiche, donc pas de re-render de tous les consommateurs de
    // ThemeContext à chaque changement). Le minuteur est en ref pour pouvoir annuler un
    // geste précédent si l'utilisateur re-clique vite (sinon la classe pourrait être retirée
    // en plein milieu de la nouvelle transition).
    const [isTransitioning, setIsTransitioning] = useState(false);
    const transitionTimeoutRef = useRef(null);

    // Retour visuel du clic (`theme-toggle--clicked`, 150 ms), porté par un état et rendu
    // dans `className`, et non ajouté à la main sur le nœud DOM. Deux raisons :
    //   - ce bouton, et non « le premier `.theme-toggle` du document » : une page de
    //     documentation en compte plusieurs (header de la doc, headers rendus dans des
    //     cadres d'aperçu), et l'état est local à chaque instance ;
    //   - le même clic change `isTransitioning`, donc `className` : React réécrit alors
    //     l'attribut entier, et une classe posée par `classList.add` disparaissait dès le
    //     rendu suivant. L'animation n'était visible qu'au clic souris, grâce à `:active` ;
    //     au clavier (Entrée, Espace), elle ne se jouait jamais.
    const [isClicked, setIsClicked] = useState(false);
    const clickTimeoutRef = useRef(null);

    useEffect(() => {
        return () => {
            if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
            if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
        };
    }, []);

    // Détecte la fin de l'hydratation sans setState-dans-effet : retourne false côté serveur
    // et au premier rendu client (snapshot serveur), puis true une fois hydraté. Évite ainsi
    // toute divergence d'hydration sur les labels dépendant du thème.
    const isMounted = useSyncExternalStore(
        emptySubscribe,
        () => true,   // snapshot client
        () => false,  // snapshot serveur
    );

    // Déterminer les labels d'accessibilité seulement après hydration
    const currentThemeLabel = isMounted ? (theme === 'light' ? labels.light : labels.dark) : labels.light;
    const nextThemeLabel = isMounted ? (theme === 'light' ? labels.dark : labels.light) : labels.dark;

    /**
     * Handle button click with visual feedback.
     */
    const handleClick = () => {
        // Classe temporaire pour l'animation de clic. Un clic rapproché annule le minuteur
        // précédent, pour ne pas retirer la classe au milieu du nouveau clic.
        if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
        setIsClicked(true);
        clickTimeoutRef.current = setTimeout(() => {
            setIsClicked(false);
        }, 150);

        // Indicateur de transition local : annule un éventuel minuteur précédent (clics
        // rapprochés) avant de relancer, pour rester cohérent avec la durée réelle de
        // l'animation déclenchée par ThemeProvider (cf. runThemeTransition, 300ms).
        if (transitionTimeoutRef.current) clearTimeout(transitionTimeoutRef.current);
        setIsTransitioning(true);
        transitionTimeoutRef.current = setTimeout(() => {
            setIsTransitioning(false);
        }, 300);

        // Exécuter le changement de thème
        toggleTheme();
    };

    /**
     * Handle keyboard events (Enter and Space).
     * 
     * @param {KeyboardEvent} e - The keyboard event
     */
    const handleKeyDown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleClick();
        }
    };

    // Liste des classes construite sans espace parasite quand un modificateur est absent.
    const className = [
        'theme-toggle',
        isClicked && 'theme-toggle--clicked',
        isTransitioning && 'theme-toggle--transitioning',
    ].filter(Boolean).join(' ');

    return (
        <button
            className={className}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            title={isMounted ? interpolate(labels.switchTo, { next: nextThemeLabel }) : labels.toggle}
            aria-label={
                isMounted
                    ? interpolate(labels.current, {
                          current: currentThemeLabel,
                          next: nextThemeLabel,
                      })
                    : labels.toggle
            }
            aria-live="polite"
            aria-pressed={isMounted ? theme === 'dark' : false}
            type="button"
        >
            {/* Icône soleil/lune animée */}
            <SunMoonIcon />

            {/* Indicateur visuel de transition */}
            {isTransitioning && (
                <div className="theme-toggle__transition-indicator" aria-hidden="true">
                    <div className="spinner"></div>
                </div>
            )}

            {/* Texte accessible caché pour les lecteurs d'écran */}
            <span className="sr-only">
                {labels.toggle}
            </span>
        </button>
    );
};

export default ThemeToggleButton;