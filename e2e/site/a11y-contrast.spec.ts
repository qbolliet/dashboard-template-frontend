import { test } from '@playwright/test';
import { CONTRAST_THEMES, expectReadableContrast } from '../helpers/contrast';
import type { ContrastPage } from '../helpers/contrast';
import { firstRouteOfType, locales } from '../helpers/routes';

// =================================================================
// CONTRASTE WCAG AA — une page du site, clair et sombre
// =================================================================
// La méthode de mesure et ses limites sont décrites dans e2e/helpers/contrast.ts.
//
// La page est DÉDUITE du manifeste : la première page `indicator` (graphique, axes,
// légende — la page la plus dense en textes colorés), sinon la racine de la langue.
// Ainsi la spec reste vraie sur le manifeste minimal qu'écrit `npm run eject`, qui ne
// déclare aucun indicateur.

const locale = locales[0];
const indicator = firstRouteOfType('indicator', locale);

const TARGET: ContrastPage = indicator
  ? { label: `indicateur ${indicator}`, path: indicator, ready: 'svg text' }
  : { label: `accueil /${locale}`, path: `/${locale}`, ready: 'main' };

for (const theme of CONTRAST_THEMES) {
  test(`${TARGET.label} — ${theme}`, async ({ page }) => {
    await expectReadableContrast(page, TARGET, theme);
  });
}
