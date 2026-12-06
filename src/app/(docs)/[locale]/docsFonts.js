import localFont from 'next/font/local';

// =================================================================
// POLICES DE LA DOCUMENTATION — JetBrains Mono
// =================================================================
// JetBrains Mono sert UNIQUEMENT à la documentation (blocs de code, `code` en ligne, valeurs
// de tokens). Elle n'est donc pas chargée par src/app/layout.tsx, qui ne porte que la
// police du template (Inter) : l'application de démonstration ne la télécharge jamais.
//
// Même montage que Inter dans src/app/layout.tsx : un appel next/font/local par
// sous-ensemble, car l'option `subsets` n'existe que pour next/font/google. Les deux appels
// partagent la même `font-family` et portent chacun leur `unicode-range` (plages de
// `unicode.json` du paquet) ; le navigateur compose les deux faces. Les options doivent
// rester des littéraux : next/font les analyse statiquement.
//
// DEUX PIÈGES DE next/font/local, constatés dans le navigateur :
//   - la valeur de `--font-jetbrains-mono` est le nom de la CONSTANTE (`jetbrainsMono`), pas
//     celui d'un `font-family` déclaré à la main : les deux faces doivent donc déclarer
//     exactement ce nom, sinon le var() ne désigne aucune face chargée ;
//   - par défaut, next/font ajoute une face de repli « Fallback » calée sur Arial, placée
//     AVANT `ui-monospace` dans la liste. Arial existant partout, le code s'afficherait en
//     Arial tant que la police ne charge pas. `adjustFontFallback: false` la supprime : le
//     repli est alors la police à chasse fixe du système (`--docs-font-mono`).
//
// À DÉPLACER AVEC LE LAYOUT. Les chemins `src` sont relatifs à CE fichier : si le layout
// change de dossier, déplacer ce fichier avec lui et ajuster le nombre de `../` de chaque
// chemin (quatre depuis src/app/(docs)/[locale]/).

const jetbrainsMono = localFont({
  src: '../../../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2',
  weight: '400 700',
  display: 'swap',
  adjustFontFallback: false,
  variable: '--font-jetbrains-mono',
  declarations: [
    { prop: 'font-family', value: 'jetbrainsMono' },
    {
      prop: 'unicode-range',
      value:
        'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
    },
  ],
});

const jetbrainsMonoLatinExt = localFont({
  src: '../../../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-ext-wght-normal.woff2',
  weight: '400 700',
  display: 'swap',
  preload: false,
  variable: '--font-jetbrains-mono-latin-ext',
  declarations: [
    { prop: 'font-family', value: 'jetbrainsMono' },
    {
      prop: 'unicode-range',
      value:
        'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
    },
  ],
});

/**
 * Class names that define the JetBrains Mono CSS variables.
 * Put them on the DocsShell root (not on `<html>`): `--docs-font-mono` is declared there.
 */
export const docsFontClassName = `${jetbrainsMono.variable} ${jetbrainsMonoLatinExt.variable}`;
