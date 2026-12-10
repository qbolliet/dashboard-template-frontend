// =================================================================
// SCRIPT D'INITIALISATION DU THÈME — posé dans le <head>, avant le premier paint
// =================================================================
// Motif « no-flash » de next-themes : exécuté de façon synchrone dans le <head>, avant le
// premier paint et l'hydratation React, il résout le thème (localStorage, puis préférence
// système) et pose `data-theme` sur <html>. Une page sombre ne s'affiche donc jamais
// d'abord en clair. ThemeProvider relit ensuite cet attribut comme source unique de vérité
// (cf. themeStore.js).
//
// - Inline et sans URL : le sous-chemin de déploiement (basePath) ne peut pas le casser, et
//   un fichier externe arriverait de toute façon après le premier paint.
// - Le choix mémorisé prime sur la préférence système, lue seulement en repli.
// - `try/catch` muet : localStorage lève en navigation privée sur certains navigateurs ; le
//   pire cas acceptable est alors un thème clair, jamais une page blanche.
// - La clé de stockage vient de THEME_STORAGE_KEY : le script et le fournisseur lisent et
//   écrivent la même clé, définie en un seul endroit.


import { THEME_STORAGE_KEY } from './themeStore';

/**
 * Builds the inline script that applies the stored or system theme before the first paint.
 *
 * @param {string} [storageKey=THEME_STORAGE_KEY] - localStorage key holding the chosen theme.
 * @returns {string} Self-invoking JavaScript source, to inline in a `<script>` of `<head>`.
 */
export const buildThemeInitScript = (storageKey = THEME_STORAGE_KEY) =>
    // JSON.stringify produit un littéral de chaîne JavaScript valide, guillemets échappés
    // compris : la clé ne peut pas sortir de sa chaîne.
    `(function(){try{var t=localStorage.getItem(${JSON.stringify(storageKey)});if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

/** Source of the theme init script, built from THEME_STORAGE_KEY. */
export const THEME_INIT_SCRIPT = buildThemeInitScript();
