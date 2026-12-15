'use client';

// Importation des modules
import { createContext } from 'react';
import { useTheme } from '@/features/theme/hooks/useTheme';
import ThemeScope from '@/features/theme/providers/ThemeScope';
import SunMoonIcon from '@/components/icons/SunMoonIcon/SunMoonIcon';
import { interpolate } from '@/utils/i18n/interpolate';
import { useDocsLocale } from '../../providers/DocsLocaleProvider';
import './PreviewFrame.scss';

/**
 * Theme currently displayed by the enclosing preview frame.
 *
 * Exposé parce qu'un descendant qui veut RESCOPER la cascade doit porter `data-theme`
 * lui aussi : les blocs de base étant déclarés `:root, [data-theme]`, c'est cet attribut
 * — et lui seul — qui fait redéclarer les tokens sur un élément, et donc y résoudre leurs
 * indirections. Sans lui, une surcharge de primitive posée sur un sous-arbre reste sans
 * effet sur les tokens qui en dérivent (cf. <TokenPlayground>). Vaut `null` hors d'un
 * cadre, ce qui le distingue de `useTheme()`.
 *
 * @type {React.Context<'light'|'dark'|null>}
 */
export const PreviewThemeContext = createContext(null);

// =================================================================
// PREVIEW FRAME — cadre d'aperçu, avec bascule clair/sombre LOCALE
// =================================================================
// Le cadre pose `data-theme` sur LUI-MÊME, et non sur <html>. C'est la démonstration la
// plus parlante du système de tokens : les tokens étant des
// propriétés personnalisées CSS, une surcharge est scopable à un sous-arbre, et deux
// apparences du même composant peuvent coexister sur une même page — sans variante de
// code, sans prop supplémentaire, sans rebuild.
//
// ⚠️ CE QUI REND CETTE BASCULE POSSIBLE — À NE PAS DÉFAIRE
// Une propriété personnalisée est substituée à l'élément où elle est DÉCLARÉE, puis
// héritée figée. Si les tokens n'étaient déclarés que sur `:root`, une indirection
// comme `--tab-pill-bg: var(--color-surface)` se résolvait sur <html> et un descendant
// portant `data-theme` ne pourrait PLUS la changer : seules les règles lisant une
// primitive en direct basculaient, et l'aperçu ressortirait à moitié thémé. C'est
// exactement le piège documenté dans ThemeProvider.js (le bug de palette du globe).
// Les blocs de base sont donc déclarés `:root, [data-theme] { … }` dans les
// _colors.scss et les deux fichiers globaux. Revenir à `:root` seul casse ce cadre en
// silence — rien ne lèvera d'erreur, l'aperçu sera juste faux.
//
// Le même piège existe à l'envers : une règle `[data-theme="dark"] .x { propriété }`
// reste vraie dans un cadre CLAIR posé sur une page sombre (un ancêtre lointain est
// sombre). Les composants redéclarent donc des tokens sur l'élément `[data-theme]` au lieu
// d'écrire de telles règles (cf. SunMoonIcon).
//
// LE THÈME DU CADRE VIT DANS UN <ThemeScope>
// Le cadre enveloppe son contenu dans ThemeScope (src/features/theme/providers/), qui
// fournit le contexte de thème avec une valeur LOCALE. Le bouton du coin et tout
// descendant qui appelle `useTheme()` — un <ThemeToggleButton> rendu dans un header en
// playground, le globe, un graphique qui relit les tokens — lisent et basculent donc le
// même état : celui du cadre, jamais celui de la page. Rien n'est écrit sur <html>, sur
// <body> ni dans localStorage.
//
// Tant que personne n'a basculé le cadre, ThemeScope suit le thème du site, sans état
// recopié par effet (cf. l'en-tête de ThemeScope.js) : l'hydratation rend `light` comme
// le serveur, puis le cadre adopte le thème réel en même temps que la page.
//
// Le bouton du header de la doc reste le maître : quand la page bascule, chaque cadre
// oublie son choix local et prend le thème de la page. L'icône soleil/lune du coin, et
// celle d'un <ThemeToggleButton> rendu dans le cadre, jouent alors leur transition, car
// leur état vient du `data-theme` du cadre (cf. SunMoonIcon/_tokens.scss).

/**
 * Frame body: reads the frame's theme from the enclosing ThemeScope.
 *
 * Composant séparé parce que `useTheme()` doit être appelé SOUS le ThemeScope pour lire
 * la valeur locale : appelé dans PreviewFrame lui-même, il lirait le thème de la page.
 *
 * @param {Object} props - Component props, see PreviewFrame.
 * @returns {JSX.Element} The rendered frame.
 */
const PreviewFrameSurface = ({ children, label, padded, style }) => {
    const { theme, toggleTheme } = useTheme();
    const { labels } = useDocsLocale();
    const next = theme === 'dark' ? 'light' : 'dark';
    // Noms des deux thèmes dans la langue de la page ; `theme` reste la valeur brute
    // de data-theme.
    const themeNames = { theme: labels.frame[theme], next: labels.frame[next] };

    return (
        <PreviewThemeContext.Provider value={theme}>
            <figure
                className={`doc-preview-frame${padded ? '' : ' doc-preview-frame--flush'}`}
                // LA ligne qui porte la démonstration : le thème est un attribut de CE
                // conteneur, pas du document.
                data-theme={theme}
                style={style}
                aria-label={label ?? labels.frame.label}>
                <button
                    type="button"
                    className="doc-preview-frame__theme"
                    onClick={toggleTheme}
                    aria-pressed={theme === 'dark'}
                    title={interpolate(labels.frame.themeTitle, themeNames)}
                    aria-label={interpolate(labels.frame.theme, themeNames)}>
                    <SunMoonIcon width={18} height={18} />
                </button>

                {children}
            </figure>
        </PreviewThemeContext.Provider>
    );
};

/**
 * Framed preview surface exposing a local light/dark toggle.
 *
 * The frame's theme is local: its corner button, and any descendant calling `useTheme()`,
 * switch this frame only. Until one of them is used, the frame follows the site theme; a
 * site theme change discards the frame's local choice.
 *
 * @param {Object} props - Component props.
 * @param {React.ReactNode} props.children - What to display inside the frame.
 * @param {string} [props.label] - Accessible name of the frame. Defaults to the localized
 *   « component preview » label of the documentation.
 * @param {boolean} [props.padded] - Whether to inset the content (defaults to true).
 * @param {Object} [props.style] - CSS custom properties overriding the frame's layout:
 *   `--docs-demo-min-height` and `--docs-demo-justify` for a component whose overlay (an
 *   open menu) must fit inside the frame, `--docs-demo-content-width` and
 *   `--docs-demo-content-align` for a component that should not stretch across it.
 * @returns {JSX.Element} The rendered frame.
 */
const PreviewFrame = ({ children, label, padded = true, style }) => (
    <ThemeScope>
        <PreviewFrameSurface label={label} padded={padded} style={style}>
            {children}
        </PreviewFrameSurface>
    </ThemeScope>
);

export default PreviewFrame;
