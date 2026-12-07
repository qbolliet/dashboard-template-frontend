#!/usr/bin/env node

// Garde-fou : les composants, features et gabarits de page n'imposent AUCUNE police.
//
// Installés dans un site tiers par la CLI shadcn, ils doivent prendre la police du site
// hôte. Le moindre `font-family` nommé, ou une référence à un token de police du template,
// la leur ferait écraser. Ce script échoue si un fichier de src/components/, src/features/
// (hors src/features/docs/, qui a ses propres polices), src/page-templates/, src/hooks/,
// src/utils/ ou src/styles/ :
//   - déclare un `font-family` (ou un raccourci `font:`) autre que `inherit` ;
//   - référence --font-mono, --font-sans, --font-geist-*, --font-inter,
//     --font-jetbrains-mono, ou un nom de famille (Inter, Geist, JetBrains) ;
//   - utilise une classe Tailwind de famille (font-sans, font-serif, font-mono) ;
//   - contient une chaîne de police en dur côté JavaScript (`ctx.font = '12px Foo'`,
//     `fontFamily="Foo"`, `font-family: Foo` dans une chaîne).
// Les commentaires sont retirés avant l'analyse : on peut y parler de Geist ou de
// --font-mono (c'est même le but de plusieurs en-têtes) sans déclencher d'alerte.
//
// Les chiffres alignés s'obtiennent par `font-variant-numeric: tabular-nums`. Le texte
// mesuré ou dessiné en JavaScript lit la police calculée de l'élément
// (getComputedStyle(el).fontFamily), jamais une chaîne.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SCANNED = ['src/components', 'src/features', 'src/page-templates', 'src/hooks', 'src/utils', 'src/styles'];
// Dossiers exclus (chemins POSIX relatifs à la racine du dépôt).
const EXCLUDED = ['src/features/docs'];
const EXTENSIONS = new Set(['.scss', '.css', '.js', '.jsx', '.ts', '.tsx', '.mjs']);

/**
 * Removes `//` and block comments while leaving string literals untouched, so that a
 * comment never triggers a rule and a `//` inside a URL string is not mistaken for one.
 * Newlines are preserved, which keeps reported line numbers exact. Quoted strings are
 * limited to one line: an apostrophe in JSX text cannot swallow the rest of the file.
 *
 * @param {string} source - Raw file contents.
 * @returns {string} The same text, comments replaced by blank space.
 */
function stripComments(source) {
  const re = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(?<!:)\/\/[^\n]*|\/\*[\s\S]*?\*\//g;
  return source.replace(re, (match, str) => {
    if (str !== undefined) return str;
    return match.replace(/[^\n]/g, ' ');
  });
}

// Chaque règle porte un test sur le texte SANS commentaires, ligne par ligne.
const RULES = [
  {
    // `font-family: inherit` seul est permis (contrôles de formulaire).
    message: 'déclare un font-family autre que `inherit`',
    pattern: /font-family\s*:(?!\s*inherit\b)[^;}\n]+/g,
  },
  {
    message: 'déclare un raccourci `font:` autre que `inherit` (il embarque une famille)',
    pattern: /(?<![-\w])font\s*:(?!\s*inherit\b)[^;}\n]+/g,
  },
  {
    message: 'référence un token de police du template (--font-mono, --font-sans, --font-geist-*, --font-inter, --font-jetbrains-mono)',
    pattern: /--font-(?:mono|sans|geist[\w-]*|inter[\w-]*|jetbrains[\w-]*)/g,
  },
  {
    message: 'nomme une famille de police (Inter, Geist, JetBrains)',
    pattern: /\b(?:Inter|Geist|JetBrains)\b/g,
  },
  {
    message: 'utilise une classe Tailwind de famille (font-sans, font-serif, font-mono)',
    pattern: /(?<![-\w])font-(?:sans|serif|mono)(?![-\w])/g,
  },
  {
    // `fontFamily="Foo"`, `fontFamily: 'Foo'`, `fontFamily = \`Foo\``. `inherit` reste permis.
    message: 'fixe une fontFamily en dur côté JavaScript',
    pattern: /fontFamily\s*[=:]\s*\{?\s*(?:"(?!inherit")[^"]*"|'(?!inherit')[^']*'|`[^`]*`)/g,
  },
  {
    // `ctx.font = '12px Foo'` : un littéral de taille suivi d'un nom de famille. Un gabarit
    // `${size}px ${family}` dont la famille est une variable est la bonne pratique.
    message: 'affecte une police en dur à un contexte canvas (`.font = "12px Foo"`)',
    pattern: /\.font\s*=\s*[`'"][^`'"]*\d(?:px|pt|rem|em)\s+(?!\$\{)[A-Za-z'"]/g,
  },
];

/**
 * Walks a directory and yields the source files worth scanning.
 *
 * @param {string} dir - Absolute directory path.
 * @returns {string[]} Absolute file paths.
 */
function walk(dir) {
  const files = [];
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT, full).split(path.sep).join('/');
    if (EXCLUDED.includes(rel)) continue;
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') continue;
      files.push(...walk(full));
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      files.push(full);
    }
  }
  return files;
}

/**
 * Applies every rule to one file.
 *
 * @param {string} file - Absolute file path.
 * @returns {string[]} One message per violation, `file:line — message : extrait`.
 */
function checkFile(file) {
  const code = stripComments(fs.readFileSync(file, 'utf8'));
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  const problems = [];
  code.split('\n').forEach((line, index) => {
    for (const rule of RULES) {
      rule.pattern.lastIndex = 0;
      const match = rule.pattern.exec(line);
      if (match) problems.push(`${rel}:${index + 1} — ${rule.message} : ${match[0].trim()}`);
    }
  });
  return problems;
}

function main() {
  const files = SCANNED.flatMap((dir) => walk(path.join(ROOT, dir)));
  if (files.length === 0) {
    console.error('check-fonts: aucun fichier analysé, les dossiers à parcourir ont changé ?');
    process.exit(1);
  }
  const problems = files.flatMap(checkFile);
  if (problems.length > 0) {
    console.error('check-fonts: des fichiers imposent une police au site hôte.\n');
    for (const problem of problems) console.error(`  ${problem}`);
    console.error(
      '\nInterdit : tout `font-family` ou `font:` nommé, toute référence à un token ou un nom ' +
        'de police du template, toute classe Tailwind de famille et toute chaîne de police en dur. ' +
        'À utiliser : supprimer la déclaration (la police du site hôte est héritée) ; ' +
        '`font-variant-numeric: tabular-nums` pour des chiffres alignés ; `font-family: inherit` ' +
        'pour un contrôle de formulaire ; getComputedStyle(el).fontFamily pour le texte mesuré en JavaScript.'
    );
    process.exit(1);
  }
  console.log(`check-fonts: OK — ${files.length} fichiers sans police imposée.`);
}

main();
