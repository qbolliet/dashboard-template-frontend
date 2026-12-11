'use client';

/**
 * Bouton de thème dans une barre d'outils
 *
 * `ThemeToggleButton` bascule le thème du fournisseur qui l'entoure. Dans une application,
 * `ThemeProvider` se place une seule fois, à la racine : le bouton se pose ensuite
 * n'importe où.
 *
 * @item theme
 */

// Importation des modules
import ThemeToggleButton from '@/features/theme/components/ThemeToggleButton/ThemeToggleButton';

const ThemeToggleBasic = ({ dictionary } = {}) => <ThemeToggleButton labels={dictionary?.theme} />;

export default ThemeToggleBasic;
