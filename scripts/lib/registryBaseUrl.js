// =================================================================
// URL DE BASE DU REGISTRY — source unique
// =================================================================
// Lue par scripts/build-registry.js, qui réécrit les `registryDependencies` en URLs
// absolues, et par scripts/build-docs-index.js, qui l'émet dans docs/__docs__.js pour la
// ligne d'installation des pages de composant (`npx shadcn@latest add <URL>/r/<item>.json`).
// Les deux scripts tournent dans le même `npm run generate`, donc sous le même
// environnement : `build:docs` pose l'URL de GitHub Pages, `dev:docs` garde le défaut local.
//
// En local, le registry est servi par la documentation (`npm run dev:docs`, port 3001), la
// surface qui le publie ; le site, sur 3000, ne tourne pas forcément en même temps.

const DEFAULT_BASE_URL = 'http://localhost:3001';

// Slash final retiré : les appelants concatènent `/r/<item>.json`.
const REGISTRY_BASE_URL = (process.env.REGISTRY_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');

module.exports = { REGISTRY_BASE_URL, DEFAULT_BASE_URL };
