// =================================================================
// INSTALL COMMAND — ligne d'installation d'un item du registry
// =================================================================
// Rendue par <DocsPage> sous la description de toute page dont le frontmatter déclare
// `registryItem` (§8.1 de DOCS_REFONTE_ARCHITECTURE.md). L'URL de base n'est PAS écrite
// ici : elle vient de docs/__docs__.js, émis par scripts/build-docs-index.js depuis la même
// source que scripts/build-registry.js (scripts/lib/registryBaseUrl.js). La commande
// désigne donc toujours le registry que ce même `npm run generate` a publié.

/**
 * Builds the shadcn CLI command installing one registry item.
 *
 * The item URL is absolute: a bare name would resolve against shadcn's OFFICIAL registry,
 * where this project's items do not exist.
 *
 * @param {string} baseUrl - Registry base URL, without trailing slash
 *   (e.g. `'https://example.github.io/dashboard-template-frontend'`).
 * @param {string} item - Registry item name, e.g. `'stat-card'`.
 * @returns {string} The command, e.g. `npx shadcn@latest add <base>/r/stat-card.json`.
 */
export const installCommand = (baseUrl, item) =>
    `npx shadcn@latest add ${baseUrl.replace(/\/+$/, '')}/r/${item}.json`;
