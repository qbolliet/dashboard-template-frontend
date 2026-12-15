import { test, expect } from '@playwright/test';
import { docsEntryRoute } from './helpers/routes';

// =================================================================
// DOCUMENTATION BILINGUE — /<langue>/…, repli, sélecteur de langue
// =================================================================
// La documentation est servie sous /fr/… et /en/…, avec les mêmes slugs dans les
// deux langues. L'internationalisation du SITE est couverte par e2e/site/i18n.spec.ts.
// Le repli d'une page non traduite est couvert par scripts/lib/docsIndex.test.js :
// `verify` refuse une page servie dans une seule langue.

test('la porte d\'entrée / redirige vers une langue servie', async ({ page }) => {
  await page.goto(docsEntryRoute());

  await page.waitForURL(/\/(fr|en)\/?$/);
  const locale = new URL(page.url()).pathname.split('/').filter(Boolean)[0];
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
});

for (const [locale, heading] of [['fr', 'Ce que contient le template'], ['en', 'What the template contains']]) {
  test(`/${locale} sert sa propre traduction, sans bandeau de repli`, async ({ page }) => {
    await page.goto(`/${locale}`);

    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    // Le corps hérite de la langue de la page : seul un texte servi en repli porte son
    // propre `lang`.
    await expect(page.locator('article.docs-prose')).not.toHaveAttribute('lang');
    await expect(page.getByRole('heading', { level: 2, name: heading })).toBeVisible();
    await expect(page.locator('.docs-page-header__fallback')).toHaveCount(0);
  });
}

test('le sélecteur passe de fr à en en conservant le slug et la section', async ({ page }) => {
  await page.goto('/fr/design-system/customization#niveau-b-role-semantique');

  await page.getByRole('button', { name: /Changer de langue/ }).click();
  await page.getByRole('option', { name: 'English' }).click();

  // L'ancre est traduite : la même section porte un autre identifiant en anglais.
  await page.waitForURL('**/en/design-system/customization#level-b-semantic-role');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#level-b-semantic-role')).toBeVisible();
});
