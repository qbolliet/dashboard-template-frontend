import { test, expect } from '@playwright/test';
import { docsEntryRoute } from './helpers/routes';

// =================================================================
// DOCUMENTATION BILINGUE — /<langue>/…, repli, sélecteur de langue
// =================================================================
// La documentation est servie sous /fr/… et /en/… (D1), avec les mêmes slugs dans les
// deux langues (D2). Une page sans traduction est servie dans la langue de référence avec
// un bandeau (D8). L'internationalisation du SITE est couverte par e2e/site/i18n.spec.ts.

test('la porte d\'entrée / redirige vers une langue servie', async ({ page }) => {
  await page.goto(docsEntryRoute());

  await page.waitForURL(/\/(fr|en)\/?$/);
  const locale = new URL(page.url()).pathname.split('/').filter(Boolean)[0];
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
});

test('/en sert la langue anglaise, en repli sur le français avec un bandeau', async ({ page }) => {
  await page.goto('/en');

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.docs-shell')).toHaveAttribute('lang', 'en');
  // Le chrome est traduit…
  await expect(page.getByRole('navigation', { name: 'Documentation sections' })).toBeVisible();
  // …le bandeau l'annonce dans la langue de la page…
  await expect(page.getByRole('note')).toContainText('Not translated yet');
  // …et le corps porte la langue du texte réellement servi.
  await expect(page.locator('article.docs-prose')).toHaveAttribute('lang', 'fr');
});

test('/fr n\'affiche aucun bandeau de repli', async ({ page }) => {
  await page.goto('/fr');

  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('.docs-page-header__fallback')).toHaveCount(0);
});

test('le sélecteur passe de fr à en en conservant le slug et l\'ancre', async ({ page }) => {
  await page.goto('/fr/design-system/customization#niveau-a-rebranding-global');

  await page.getByRole('button', { name: /Changer de langue/ }).click();
  await page.getByRole('option', { name: 'English' }).click();

  await page.waitForURL('**/en/design-system/customization#niveau-a-rebranding-global');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
