import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { expectFlagFallback, openMenu, readChips, routeFlags, stylesApplied } from '../helpers/flags';
import type { Mode } from '../helpers/flags';
import { locales } from '../helpers/routes';

// =================================================================
// LANGUAGESWITCHER — header du site
// =================================================================
// Ce que seul un vrai navigateur vérifie, dans le header de la racine d'une langue :
//
//   C5  — ordre de résolution des drapeaux : fichier local → flagcdn.com → CODE PAYS.
//         flagcdn.com injoignable : les drapeaux locaux s'affichent ; fichier local absent :
//         drapeau du CDN ; les deux hors d'atteinte : le code pays et non l'icône d'image
//         cassée de Chromium, sans décaler la mise en page (cf. e2e/helpers/flags.ts).
//   C18 — à 375 px, le menu du header ne sort pas de l'écran.
//
// Dans le dépôt template, le playground de la documentation est couvert à part, par
// e2e/docs/language-switcher.spec.ts.

// Racine de la première langue du manifeste : le header y est toujours monté, quel que
// soit l'arbre de navigation (manifeste de démonstration ou manifeste minimal d'eject).
const HOME = `/${locales[0]}`;

/** Locates the switcher mounted in the site header. */
const headerSwitcher = (page: Page) =>
  page.getByRole('banner').locator('.lang-switch');

test.describe('LanguageSwitcher — drapeaux injoignables, repli sur le code pays (C5)', () => {
  test("header : fichier local et CDN injoignables, le code pays remplace l'image cassée, sans décalage", async ({ browser, baseURL }) => {
    await expectFlagFallback(browser, baseURL, HOME, headerSwitcher);
  });
});

test.describe('LanguageSwitcher — ordre de résolution des drapeaux (C5)', () => {
  const cases: Array<{ mode: Mode; expected: RegExp; label: string }> = [
    { mode: 'cdn-blocked', expected: /\/flags\/[a-z]{2}\.svg$/, label: 'flagcdn.com injoignable : drapeaux locaux' },
    { mode: 'local-missing', expected: /^https:\/\/flagcdn\.com\/[a-z]{2}\.svg$/, label: 'fichier local absent : drapeau du CDN' },
  ];

  for (const { mode, expected, label } of cases) {
    test(label, async ({ browser, baseURL }) => {
      // Contexte neuf : cache vide, voir la note du test précédent.
      const context = await browser.newContext({ baseURL, reducedMotion: 'reduce' });
      const page = await context.newPage();
      await routeFlags(page, mode);
      await page.goto(HOME, { waitUntil: 'networkidle' });

      const root = headerSwitcher(page);
      await expect(root).toBeVisible();
      await stylesApplied(root);
      await openMenu(root);

      // Le drapeau se peint (visible) depuis la bonne source, sans retomber sur le texte.
      await expect(async () => {
        const chips = await readChips(root);
        expect(chips.length).toBeGreaterThan(1);
        expect(chips.every((chip) => chip.imgState === 'visible')).toBe(true);
      }).toPass({ timeout: 5_000 });

      const sources = await root.locator('.lang-switch-flag img').evaluateAll((imgs) =>
        imgs.map((img) => (img as HTMLImageElement).getAttribute('src') ?? ''),
      );
      for (const src of sources) expect(src).toMatch(expected);

      await context.close();
    });
  }
});

test.describe('LanguageSwitcher — menu aligné à droite (C18)', () => {
  test('header du site à 375 px : le menu ne sort pas de l\'écran', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await routeFlags(page, 'served');
    await page.goto(HOME, { waitUntil: 'networkidle' });

    const root = headerSwitcher(page);
    await expect(root).toBeVisible();
    const listbox = await openMenu(root);
    const menu = await listbox.boundingBox();

    expect(menu!.x).toBeGreaterThanOrEqual(0);
    expect(menu!.x + menu!.width).toBeLessThanOrEqual(375 + 0.5);
  });
});

