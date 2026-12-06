import { test, expect } from '@playwright/test';

// =================================================================
// DOCUMENTATION MONOLINGUE — barrière contre un segment de langue
// =================================================================
// Décision de P5.4 : la documentation du template n'a pas de segment de langue. Elle
// partage pourtant src/app/layout.tsx avec le site, dont le script inline lit la langue
// dans le premier segment d'URL : ce test vérifie qu'aucune page de la doc n'en hérite
// d'une autre langue que celle par défaut, ni d'une redirection.
// L'internationalisation du SITE est couverte par e2e/site/i18n.spec.ts.

test('le site de documentation reste monolingue', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  expect(new URL(page.url()).pathname).toBe('/');
});
