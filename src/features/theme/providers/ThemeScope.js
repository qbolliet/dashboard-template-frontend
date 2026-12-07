'use client';

import { useContext, useState } from 'react';
import { ThemeContext } from '@/features/theme/providers/ThemeProvider';
import { getServerTheme, getSystemTheme } from '@/features/theme/utils/themeStore';

// =================================================================
// THEME SCOPE — un thème LOCAL à un sous-arbre
// =================================================================
// ThemeProvider pilote le thème de la page : il lit et écrit `data-theme` sur <html>,
// mémorise le choix dans localStorage et pose la classe `theme-transitioning` sur <body>.
// ThemeScope fournit le même contexte (ThemeContext) à un sous-arbre, avec une valeur
// locale : un <ThemeToggleButton>, un globe ou un graphique rendu dedans appelle
// `useTheme()` comme partout, mais lit et bascule le thème du scope.
//
// Ce qu'il ne fait pas, volontairement :
// - il ne touche ni à <html> ni à <body>, et rien ne persiste : basculer un cadre d'aperçu
//   ne doit jamais changer la page ni la préférence mémorisée ;
// - il ne pose aucun attribut DOM. C'est au conteneur qui l'utilise de porter
//   `data-theme={theme}` sur son propre élément (cf. PreviewFrame) : c'est cet attribut
//   qui fait redéclarer les tokens `:root, [data-theme] { … }` sur le sous-arbre.
//
// PAS DE SYNCHRONISATION PAR EFFET : `override` reste null tant que personne n'a basculé
// le scope, et le scope suit alors le thème du contexte parent (la page, ou un scope
// englobant). Il redevient null dès que le parent change (cf. plus bas) : un choix local
// dure jusqu'à la prochaine bascule de la page. Un `useState(parentTheme)` recopié par un `useEffect` serait un état
// dupliqué, et il casserait l'hydratation : le parent rend `light` côté serveur puis
// adopte la vraie valeur juste après (cf. l'en-tête de ThemeProvider.js) ; en lisant le
// parent à chaque rendu, le scope suit ce passage sans divergence.

/**
 * Provides a local light/dark theme to a subtree through the shared theme context.
 *
 * The scope follows the enclosing theme (site provider or outer scope) until one of its
 * own actions is called; from then on it keeps its own value, until the enclosing theme
 * changes, which discards the local choice and realigns the scope. It never writes to
 * `<html>`, `<body>` or `localStorage`. The caller is responsible for putting
 * `data-theme={theme}` on the element that wraps the subtree, so that CSS tokens follow.
 *
 * @param {Object} props - Component props.
 * @param {React.ReactNode} props.children - Subtree that reads the local theme through
 *   `useTheme()`.
 * @returns {JSX.Element} The context provider wrapping `children`.
 */
const ThemeScope = ({ children }) => {
    // Contexte englobant : ThemeProvider (la page) ou un autre ThemeScope. Absent si le
    // scope est rendu hors de tout fournisseur (test isolé, item installé seul) : on retombe
    // alors sur la valeur serveur, `light`, comme ThemeProvider pendant l'hydratation.
    const parent = useContext(ThemeContext);
    const parentTheme = parent?.theme ?? getServerTheme();

    // null = aucun choix local : le scope suit le parent.
    const [override, setOverride] = useState(null);

    // UN CHANGEMENT DU PARENT EFFACE LE CHOIX LOCAL. Quand la page bascule (bouton du
    // header de la doc, préférence système, autre onglet), chaque scope reprend le thème
    // de la page, même s'il avait été basculé à la main : le bouton du header « passe tout
    // en clair » ou « tout en sombre ». Le choix local ne vaut donc que jusqu'au prochain
    // changement du parent.
    //
    // Ajustement PENDANT LE RENDU (motif documenté par React, « storing information from
    // previous renders »), et non dans un effet : un effet rendrait d'abord le cadre avec
    // le choix précédent, puis une seconde fois avec le nouveau thème. L'icône soleil/lune
    // démarrerait alors sa transition une image trop tard, et le cadre clignoterait.
    //
    // Pourquoi mémoriser le parent plutôt que d'attacher au choix le thème contre lequel
    // il a été fait (`{ theme, base }`, choix ignoré si `base` diffère) : la page
    // revenant à `base` ressusciterait un choix périmé. Clair → cadre sombre → page sombre
    // → page claire : le cadre redeviendrait sombre au lieu de suivre la page.
    const [seenParentTheme, setSeenParentTheme] = useState(parentTheme);
    if (seenParentTheme !== parentTheme) {
        setSeenParentTheme(parentTheme);
        setOverride(null);
    }

    const theme = override ?? parentTheme;

    /**
     * Flips the local theme between light and dark.
     */
    const toggleTheme = () => {
        // Mise à jour FONCTIONNELLE : deux appels dans le même événement doivent produire
        // deux bascules (et ramener au thème de départ), comme dans ThemeProvider. Lire
        // `theme` depuis la fermeture ferait calculer deux fois la même cible.
        setOverride((current) => ((current ?? parentTheme) === 'dark' ? 'light' : 'dark'));
    };

    /**
     * Sets the local theme to a specific value.
     *
     * @param {string} newTheme - 'light' or 'dark'.
     */
    const setTheme = (newTheme) => {
        if (newTheme !== 'light' && newTheme !== 'dark') {
            console.warn('Thème non valide. Utilisez "light" ou "dark".');
            return;
        }
        setOverride(newTheme);
    };

    // Même forme que la valeur de ThemeProvider : un consommateur qui déstructure `isDark`
    // (le globe) ou `syncWithSystemTheme` ne doit pas casser dans un scope.
    const contextValue = {
        theme,
        isDark: theme === 'dark',
        isLight: theme === 'light',

        toggleTheme,
        setTheme,
        // Dans un scope, « se resynchroniser » veut dire oublier le choix local et suivre
        // de nouveau le parent : c'est lui qui suit la préférence système.
        syncWithSystemTheme: () => setOverride(null),

        getSystemTheme,
    };

    return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
};

export default ThemeScope;
