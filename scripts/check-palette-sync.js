#!/usr/bin/env node

// Vérifie que les teintes déclarées dans src/styles/globals/primitives/colors.scss et celles
// dupliquées en littéraux HSL dans src/utils/encoding/scales.js (PALETTE,
// SEQUENTIAL) restent numériquement identiques. Les deux fichiers ne peuvent pas
// partager une source unique à l'exécution : scales.js a besoin de chaînes HSL
// concrètes, résolues au chargement du module (SSR compris) et parsables par
// d3-color pour l'export canvas — un `var(--color-navy)` non résolu y échouerait.
// Ce script comble l'écart en comparant les deux fichiers au build/lint.

const fs = require('fs');
const path = require('path');

const COLORS_SCSS = path.join(__dirname, '../src/styles/globals/primitives/colors.scss');
const ENCODING_JS = path.join(__dirname, '../src/utils/encoding/scales.js');
const EPSILON = 1e-6;

/**
 * Parses `--color-<name>: h s% l%;` declarations from the base block only
 * (i.e. before the first `[data-theme="…"]` override block), since PALETTE/SEQUENTIAL
 * only mirror theme-invariant tokens.
 *
 * The cut targets a VALUED ATTRIBUTE selector (`[data-theme=`) rather than a bare
 * `[data-theme`: the base block is declared `:root, [data-theme] { … }` so that the
 * cascade resolves again on a container carrying its own theme (see the header of
 * primitives/colors.scss). Cutting at the first `[data-theme` would therefore empty the
 * block, and this script would report the whole palette as missing.
 *
 * @param {string} scss - Full contents of primitives/colors.scss.
 * @returns {Map<string, {h: number, s: number, l: number}>} Token name -> HSL triple.
 */
function parseScssTokens(scss) {
  // Les commentaires sont retirés AVANT la coupure : l'en-tête de colors.scss cite
  // `[data-theme="dark"]` en prose, et un commentaire ne doit pas piloter un parseur.
  const code = scss.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const rootBlock = code.split(/\[data-theme\s*=/)[0];
  const tokens = new Map();
  const re = /--color-([a-z0-9-]+):\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%\s*;/g;
  let match;
  while ((match = re.exec(rootBlock)) !== null) {
    const [, name, h, s, l] = match;
    tokens.set(name, { h: parseFloat(h), s: parseFloat(s), l: parseFloat(l) });
  }
  return tokens;
}

/**
 * Parses `'hsl(h, s%, l%)', // --color-<name>` entries from scales.js.
 *
 * @param {string} js - Full contents of scales.js.
 * @returns {Array<{name: string, h: number, s: number, l: number, line: string}>} Parsed entries.
 */
function parseJsEntries(js) {
  const entries = [];
  const re = /hsl\(\s*([\d.]+),\s*([\d.]+)%,\s*([\d.]+)%\s*\)[^\n]*--color-([a-z0-9-]+)/g;
  let match;
  while ((match = re.exec(js)) !== null) {
    const [line, h, s, l, name] = match;
    entries.push({ name, h: parseFloat(h), s: parseFloat(s), l: parseFloat(l), line });
  }
  return entries;
}

function main() {
  const scssTokens = parseScssTokens(fs.readFileSync(COLORS_SCSS, 'utf8'));
  const jsEntries = parseJsEntries(fs.readFileSync(ENCODING_JS, 'utf8'));

  if (jsEntries.length === 0) {
    console.error('check-palette-sync: no --color-* entry found in scales.js, check the regex.');
    process.exit(1);
  }

  const errors = [];
  for (const entry of jsEntries) {
    const token = scssTokens.get(entry.name);
    if (!token) {
      errors.push(`--color-${entry.name} is referenced in scales.js but missing from primitives/colors.scss.`);
      continue;
    }
    const drifted =
      Math.abs(token.h - entry.h) > EPSILON ||
      Math.abs(token.s - entry.s) > EPSILON ||
      Math.abs(token.l - entry.l) > EPSILON;
    if (drifted) {
      errors.push(
        `--color-${entry.name} is out of sync: primitives/colors.scss = ${token.h} ${token.s}% ${token.l}%, ` +
        `scales.js = ${entry.h} ${entry.s}% ${entry.l}%.`
      );
    }
  }

  if (errors.length > 0) {
    console.error('check-palette-sync: primitives/colors.scss and scales.js have diverged:\n');
    for (const err of errors) console.error(`  - ${err}`);
    console.error('\nRealign the HSL values in both files (see the comment at the top of scales.js).');
    process.exit(1);
  }

  console.log(`check-palette-sync: ${jsEntries.length} colors in sync between primitives/colors.scss and scales.js.`);
}

main();
