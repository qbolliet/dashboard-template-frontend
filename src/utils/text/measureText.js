// =================================================================
// MEASURE TEXT — mesure de largeur de texte
// =================================================================
// Promu depuis src/features/chart/utils/measureText.js avec la légende de taille
// (src/components/legend/SizeLegend), désormais partagée par le chart et le globe.
// Le chart garde ses helpers d'axe (tickCountFor) et réexporte cette fonction.
//
// Mesure via un canvas caché, réutilisé entre appels. On y ajoute un cache des
// largeurs déjà mesurées (clé = police + texte) : les composants d'axe rappellent
// measureText() sur les mêmes libellés de ticks à chaque rendu, sans que la
// police ne change — le cache évite de re-mesurer inutilement le canvas.
//
// AUCUNE POLICE EN DUR. Les composants n'imposent pas de police : ils héritent de celle du
// site hôte. La mesure doit donc porter sur cette même police — celle que le navigateur
// calcule pour <body>, dont le texte SVG des graphiques hérite. On la lit une fois
// (getComputedStyle) et on la mémorise ; l'appelant qui mesure un texte dans une autre
// police la passe explicitement.

let measureCtx = null;
let inheritedFamily = null;
const widthCache = new Map();

/**
 * Reads the font family the page computes for `<body>` (the one inherited by every
 * component), memoised after the first successful read.
 *
 * @returns {string} A CSS font-family list, usable in a canvas `font` shorthand.
 */
function readInheritedFamily() {
  if (inheritedFamily === null) {
    const computed = getComputedStyle(document.body).fontFamily;
    // Valeur vide (environnement sans feuille de style) : on ne mémorise pas, pour relire
    // une fois les styles chargés, et on retombe sur la police système le temps d'y arriver.
    if (!computed) return 'sans-serif';
    inheritedFamily = computed;
  }
  return inheritedFamily;
}

/**
 * Measures a string's rendered width at a given font size/family, using a
 * hidden canvas 2D context. Falls back to a rough monospace estimate when
 * canvas is unavailable (server-side render pass, or an environment without a
 * 2D context such as jsdom).
 *
 * @param {string} text - Text to measure.
 * @param {number} [fontSize=11] - Font size in px.
 * @param {string} [fontFamily] - Font family. Defaults to the family computed for `<body>`,
 *   i.e. the one the host site gives to every component.
 * @returns {number} Estimated width in px.
 */
export function measureText(text, fontSize = 11, fontFamily) {
  const str = String(text);
  if (typeof document === 'undefined') return str.length * fontSize * 0.6;
  const family = fontFamily ?? readInheritedFamily();
  const cacheKey = `${fontSize}|${family}|${str}`;
  const cached = widthCache.get(cacheKey);
  if (cached !== undefined) return cached;

  // Estimation grossière (0.6 × taille de police / caractère) quand aucun canvas
  // n'est disponible : premier passage SSR d'un Client Component, ou contexte 2D
  // absent (getContext renvoie null, par exemple sous jsdom).
  const estimate = () => str.length * fontSize * 0.6;

  if (!measureCtx) {
    const canvas = document.createElement('canvas');
    measureCtx = canvas.getContext('2d');
  }
  if (!measureCtx) return estimate();
  measureCtx.font = `${fontSize}px ${family}`;
  const width = measureCtx.measureText(str).width;
  widthCache.set(cacheKey, width);
  return width;
}
