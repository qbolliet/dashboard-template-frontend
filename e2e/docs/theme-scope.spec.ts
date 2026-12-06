import { test, expect, type Locator, type Page } from '@playwright/test';
import { setSiteTheme } from '../helpers/theme';
import { clickUntil, playgroundFrame } from './helpers/previewFrame';

// =================================================================
// PORTÉE DES BOUTONS DE THÈME — page ou cadre d'aperçu
// =================================================================
// Le bouton du header de la documentation bascule toute la page (`data-theme` sur <html>).
// Un bouton de thème rendu DANS un cadre d'aperçu — ici le <ThemeToggleButton> du
// <Header> en playground — ne bascule que ce cadre : PreviewFrame enveloppe son contenu
// dans un ThemeScope, qui fournit à `useTheme()` un état local.
//
// Avant correctif, ce bouton appelait le `toggleTheme` global : il basculait la page
// entière, et l'icône soleil/lune du cadre prenait la forme de celle du header (masque
// `#moon-mask` dupliqué, sélecteur `[data-theme="dark"] .sun-and-moon` d'ancêtre).

/**
 * Reads the inherited `--sun-moon-progress` of an icon (0 = sun, 1 = moon).
 *
 * @param icon - A `.sun-and-moon` SVG.
 * @returns The trimmed computed value.
 */
async function iconProgress(icon: Locator): Promise<string> {
  return icon.evaluate((el) => getComputedStyle(el).getPropertyValue('--sun-moon-progress').trim());
}

/**
 * Opens /fr/features/header with a light site and returns the Header playground frame.
 *
 * @param page - Page under test.
 * @returns The frame locator.
 */
async function openHeaderPlayground(page: Page): Promise<Locator> {
  await setSiteTheme(page, 'light');
  await page.goto('/fr/features/header', { waitUntil: 'networkidle' });

  const frame = playgroundFrame(page, 'Header');
  await expect(frame.locator('.theme-toggle')).toBeVisible();
  await expect(frame).toHaveAttribute('data-theme', 'light');
  return frame;
}

test.describe('portée des boutons de thème — /fr/features/header', () => {
  test('le bouton de thème rendu dans le cadre ne bascule que le cadre', async ({ page }) => {
    const frame = await openHeaderPlayground(page);
    const html = page.locator('html');

    await clickUntil(frame.locator('.theme-toggle'), () =>
      expect(frame).toHaveAttribute('data-theme', 'dark', { timeout: 1_000 }),
    );

    // La page n'a pas bougé, ni sa préférence mémorisée.
    await expect(html).toHaveAttribute('data-theme', 'light');
    expect(await page.evaluate(() => window.localStorage.getItem('theme'))).toBe('light');

    // Le bouton du coin du cadre lit le MÊME état local que le bouton du header rendu.
    await expect(frame.locator('.doc-preview-frame__theme')).toHaveAttribute('aria-pressed', 'true');

    // Icônes : lune dans le cadre, soleil dans le header de la page.
    await expect.poll(() => iconProgress(frame.locator('.theme-toggle .sun-and-moon'))).toBe('1');
    await expect.poll(() => iconProgress(page.locator('.docs-header .sun-and-moon'))).toBe('0');
  });

  test('le bouton du header de la documentation bascule <html>', async ({ page }) => {
    const frame = await openHeaderPlayground(page);
    const html = page.locator('html');

    await clickUntil(page.locator('.docs-header .theme-toggle'), () =>
      expect(html).toHaveAttribute('data-theme', 'dark', { timeout: 1_000 }),
    );

    // Sans geste dans le cadre, le cadre suit le thème du site.
    await expect(frame).toHaveAttribute('data-theme', 'dark');
    await expect.poll(() => iconProgress(page.locator('.docs-header .sun-and-moon'))).toBe('1');
  });

  test('le bouton du header de la documentation réaligne un cadre basculé à la main', async ({ page }) => {
    // La configuration coupe les animations (`reducedMotion: 'reduce'`) ; ce test vérifie
    // justement que les icônes du cadre animent, il les rallume pour lui seul.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const frame = await openHeaderPlayground(page);
    const html = page.locator('html');
    const siteToggle = page.locator('.docs-header .theme-toggle');

    // Page claire, cadre basculé en sombre depuis son propre bouton.
    await clickUntil(frame.locator('.theme-toggle'), () =>
      expect(frame).toHaveAttribute('data-theme', 'dark', { timeout: 1_000 }),
    );

    // Page → sombre : le cadre l'est déjà, mais oublie son choix local.
    await clickUntil(siteToggle, () => expect(html).toHaveAttribute('data-theme', 'dark', { timeout: 1_000 }));
    await expect(frame).toHaveAttribute('data-theme', 'dark');

    // Écoute des transitions lancées dans le cadre AVANT la bascule suivante : les deux
    // icônes (bouton du coin, bouton du header rendu) doivent animer, et pas seulement
    // sauter à leur état final.
    await frame.evaluate((figure) => {
      const seen = new Set<string>();
      (window as unknown as { __frameTransitions: Set<string> }).__frameTransitions = seen;
      figure.addEventListener('transitionrun', (event) => {
        const icon = (event.target as Element).closest('.sun-and-moon');
        if (!icon) return;
        seen.add(icon.closest('.doc-preview-frame__theme') ? 'corner' : 'header');
      });
    });

    // Page → claire : le cadre suit, au lieu de retrouver son ancien choix sombre.
    await clickUntil(siteToggle, () => expect(html).toHaveAttribute('data-theme', 'light', { timeout: 1_000 }));
    await expect(frame).toHaveAttribute('data-theme', 'light');
    await expect(frame.locator('.doc-preview-frame__theme')).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => iconProgress(frame.locator('.theme-toggle .sun-and-moon'))).toBe('0');

    await expect
      .poll(() => page.evaluate(() =>
        [...(window as unknown as { __frameTransitions: Set<string> }).__frameTransitions].sort()))
      .toEqual(['corner', 'header']);
  });

  test('chaque icône soleil/lune a son propre masque', async ({ page }) => {
    await openHeaderPlayground(page);

    const ids = await page.locator('svg.sun-and-moon mask').evaluateAll((masks) => masks.map((mask) => mask.id));
    expect(ids.length).toBeGreaterThan(1);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
