import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import "./globals.scss";
import ThemeProvider from '@/features/theme/providers/ThemeProvider';
import siteConfig from '@config/site.config.json';
import { resolveLocalized } from '@/utils/i18n/resolveLocalized';
import { DEMO_BASE_PATH } from '@/utils/navigation/basePaths';
import { withBasePath } from '@/utils/url/withBasePath';
import SWRProvider from './providers';

// =================================================================
// LAYOUT RACINE — coquille commune à toutes les surfaces du dépôt
// =================================================================
// Ce layout ne contient que ce que les surfaces partagent réellement : le document, les
// polices, les scripts d'amorçage et les providers. Le dépôt template en sert deux, à
// des racines différentes (depuis P4.2) ; un dépôt éjecté n'a plus que la seconde.
//
//   src/app/(docs)/  → le site de DOCUMENTATION, à la racine ('/'), avec son propre
//                      chrome (barre supérieure, sidebar de sections, sommaire).
//                      MONOLINGUE, en français : c'est la documentation du template,
//                      pas un livrable du consommateur (décision de P5.4).
//   src/app/(site)/  → l'APPLICATION pilotée par le manifeste, sous /demo/<langue> dans
//                      le dépôt template (à la racine une fois éjecté), avec <Header> et
//                      <Footer> — qui vivent dans le layout du segment [locale].
//
// Aucun <main> ici : chaque branche pose le sien (cf. les en-têtes des layouts).

const DEFAULT_LOCALE = siteConfig.site.defaultLocale;

// Inter, police par DÉFAUT du template, servie depuis le paquet npm
// `@fontsource-variable/inter` (next/font/local) et non depuis Google Fonts : les .woff2
// sont dans node_modules et copiés dans le build, si bien que le rendu est identique avec
// ou sans accès à internet. Variante « Variable » : un seul fichier par sous-ensemble
// couvre toutes les graisses ; seules 400 à 700 sont déclarées, ce sont les seules que le
// template utilise.
//
// POURQUOI DEUX APPELS. next/font/local ne sait pas attacher un `unicode-range` à chaque
// fichier d'une liste `src` (l'option `subsets` n'existe que pour next/font/google). Sans
// plage, le dernier @font-face déclaré masquerait l'autre. On déclare donc un appel par
// sous-ensemble, avec la même `font-family` (via `declarations`) et sa propre plage
// Unicode : le navigateur compose les deux faces et ne télécharge latin-ext que si un
// caractère de cette plage apparaît. Les plages sont celles de `unicode.json` du paquet.
// Les options doivent rester des littéraux : next/font les analyse statiquement. La valeur
// de `--font-inter` est le nom de la constante (`inter`) : les deux faces déclarent ce nom.
//
// `inter` expose la variable `--font-inter`, la seule que lit `globals.scss` ;
// `interLatinExt` n'a de variable que pour être référencé (donc conservé au build) : c'est
// son @font-face qui compte. C'est `globals.scss` qui la branche sur `--font-sans`, de sorte
// que les composants n'imposent aucune police et héritent de celle du site hôte.
const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "400 700",
  display: "swap",
  variable: "--font-inter",
  declarations: [
    { prop: "font-family", value: "inter" },
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    },
  ],
});

const interLatinExt = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2",
  weight: "400 700",
  display: "swap",
  preload: false,
  variable: "--font-inter-latin-ext",
  declarations: [
    { prop: "font-family", value: "inter" },
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
    },
  ],
});

// Métadonnées dérivées du manifeste : le titre et la description du site s'éditent dans
// config/site.config.json, pas ici. Elles sont rendues dans la langue par DÉFAUT — ce
// layout est au-dessus du segment [locale] et ne peut pas la connaître. Les pages
// localisées surchargent leur propre titre et leur propre description.
// `template` s'applique aux segments enfants uniquement (jamais à ce layout) : les pages
// générées n'ont donc qu'à renvoyer le nom de leur nœud, le suffixe du site est ajouté ici
// et nulle part ailleurs. Une page qui veut son titre verbatim utilise `title: { absolute }`.
const siteTitle = resolveLocalized(siteConfig.site.title, DEFAULT_LOCALE, DEFAULT_LOCALE);

export const metadata: Metadata = {
  title: {
    default: siteTitle,
    template: `%s — ${siteTitle}`,
  },
  description: resolveLocalized(siteConfig.site.description, DEFAULT_LOCALE, DEFAULT_LOCALE),
};

// Script anti-FOUC (pattern no-flash de next-themes) : exécuté de façon synchrone dans le
// <head>, AVANT le premier paint et l'hydratation React. Il résout le thème (localStorage puis
// préférence système) et pose data-theme sur <html> pour éviter tout flash clair → sombre.
// ThemeProvider relira ensuite cet attribut comme source unique de vérité.
// Inline et sans URL : le sous-chemin de déploiement (basePath) ne peut donc pas le casser.
const themeInitScript = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

// Correction de <html lang> AVANT LE PREMIER PAINT, pour les pages localisées.
//
// Le problème qu'il résout : `lang` est un attribut de <html>, et <html> est rendu par ce
// layout — qui est au-dessus du segment [locale] et ne peut donc pas lire la langue
// (`rootParams()` existe en Next 16 mais force le rendu dynamique, incompatible avec
// `output: 'export'`). Le HTML servi porte donc `lang="fr"` même sur /demo/en.
//
// Deux remèdes se complètent, et aucun ne suffit seul :
//   • le layout de langue pose `lang={locale}` sur son propre élément racine. Le HTML
//     SERVI est alors correct au sens de WCAG 3.1.2 (langue d'un passage), ce qui suffit
//     aux technologies d'assistance et aux moteurs ;
//   • ce script relit la langue dans l'URL et corrige `document.documentElement.lang`
//     avant le premier paint, pour que le document entier soit cohérent à l'exécution
//     (WCAG 3.1.1, langue de la page).
// LocaleProvider prend ensuite le relais pour les navigations CLIENTES, que ce script ne
// rejoue pas.
//
// CE DÉTOUR N'EXISTE QUE PARCE QUE LE DÉPÔT TEMPLATE HÉBERGE DEUX SURFACES. L'éjection
// (scripts/eject.js) met DEMO_BASE_PATH à '' et remonte [locale] en premier segment ; le
// script ci-dessous continue alors de fonctionner tel quel (voir le calcul du préfixe juste en dessous),
// mais un consommateur peut aussi promouvoir son layout de langue en layout racine et
// écrire `<html lang={locale}>` directement. Voir le guide « Internationalisation ».
//
// Le préfixe est calculé avec withBasePath : `location.pathname` porte le sous-chemin de
// DÉPLOIEMENT (/<dépôt> sur GitHub Pages), que /demo seul ne reconnaîtrait pas. L'oubli
// serait invisible en local, où le préfixe est vide — le mode de défaillance habituel de
// l'export statique.
//
// `|| '/'` N'EST PAS COSMÉTIQUE : withBasePath('') renvoie '' sans rien préfixer (c'est
// son contrat pour les entrées non absolues), si bien qu'après un eject le sous-chemin
// de déploiement disparaîtrait du calcul et le premier segment lu serait le nom du dépôt
// au lieu de la langue. Passer '/' force le préfixage et donne [] en développement,
// ['<dépôt>'] à l'export — les deux valeurs correctes.
const localePrefixSegments = withBasePath(DEMO_BASE_PATH || '/').split('/').filter(Boolean);
const localeInitScript = `(function(){try{var b=${JSON.stringify(localePrefixSegments)};var l=${JSON.stringify(siteConfig.site.locales)};var p=location.pathname.split('/').filter(Boolean);if(p.slice(0,b.length).join('/')!==b.join('/'))return;var c=p[b.length];if(l.indexOf(c)>-1){document.documentElement.lang=c;}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  // suppressHydrationWarning : les scripts d'amorçage posent data-theme et lang sur
  // <html> avant l'hydratation ; React doit ignorer ces divergences d'attribut sur cet
  // élément.
  // Variable de police (--font-inter) posée sur <html> et non sur <body> : `--font-sans`
  // (globals.scss) est déclaré sur :root et y résout son var() — déclarée plus bas, elle y
  // serait inconnue et le token retomberait sur la police système.
  return (
    <html
      lang={DEFAULT_LOCALE}
      className={`${inter.variable} ${interLatinExt.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: localeInitScript }} />
      </head>
      <body className="antialiased">
        <SWRProvider>
          <ThemeProvider>
            {children}
          </ThemeProvider>
        </SWRProvider>
      </body>
    </html>
  );
}
