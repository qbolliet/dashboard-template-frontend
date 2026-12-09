import { test, expect, type Locator } from '@playwright/test';
import { expectStyled, playgroundFrame, toggleFrameTheme } from './helpers/previewFrame';
import path from 'node:path';

// Masque le bandeau collant de la doc dans les captures de playground — cf. le fichier CSS.
const STICKY_HEADER_CSS = path.join(__dirname, 'helpers', 'screenshot.css');

// =================================================================
// RÉGRESSION VISUELLE — composants clés, clair et sombre
// =================================================================
// Le produit d'un template est son apparence : ce filet compare les composants aux
// mêmes instantanés d'une exécution à l'autre. Chaque cible est capturée à ses
// valeurs par défaut (aucune interaction avec les contrôles) — cf. e2e/README.md
// pour la procédure de régénération.
//
// « Header » est capturé à ses réglages par défaut : arbre du manifeste à trois niveaux et
// `navigationType="auto"`, donc rail latéral replié (cf. docs/playgrounds/header.jsx).
//
// Les cadres de <ComponentPlayground>/<ComponentPreview> portent leur PROPRE bascule
// clair/sombre (`.doc-preview-frame__theme`, cf. e2e/docs/helpers/previewFrame.ts) : on
// clique CE bouton plutôt que de changer le thème du site.

// Le <svg> d'un graphique existe avant ses marques : un cliché pris entre les deux montre
// des axes sans données. On attend qu'au moins une marque (classe `chart-marks-*`) soit montée.
const expectChartMarks = (frame: Locator) =>
  expect(frame.locator('[class^="chart-marks-"], [class*=" chart-marks-"]').first()).toBeAttached();

test.describe('Header (playground)', () => {
  test('clair', async ({ page }) => {
    await page.goto('/fr/features/header');
    const frame = playgroundFrame(page, 'Header');
    await expectStyled(frame, '.primary-header', 'display', 'flex');
    await expect(frame).toHaveScreenshot('header-playground-light.png', { stylePath: STICKY_HEADER_CSS });
  });

  test('sombre', async ({ page }) => {
    await page.goto('/fr/features/header');
    const frame = playgroundFrame(page, 'Header');
    await expectStyled(frame, '.primary-header', 'display', 'flex');
    await toggleFrameTheme(frame);
    await expect(frame).toHaveScreenshot('header-playground-dark.png', { stylePath: STICKY_HEADER_CSS });
  });
});

test.describe('Chart (playground)', () => {
  test('clair', async ({ page }) => {
    await page.goto('/fr/features/chart');
    const frame = playgroundFrame(page, 'Chart');
    await expectChartMarks(frame);
    await expect(frame).toHaveScreenshot('chart-playground-light.png', { stylePath: STICKY_HEADER_CSS });
  });

  test('sombre', async ({ page }) => {
    await page.goto('/fr/features/chart');
    const frame = playgroundFrame(page, 'Chart');
    await expectChartMarks(frame);
    await toggleFrameTheme(frame);
    await expect(frame).toHaveScreenshot('chart-playground-dark.png', { stylePath: STICKY_HEADER_CSS });
  });
});

test.describe('Table (playground)', () => {
  test('clair', async ({ page }) => {
    await page.goto('/fr/features/table');
    const frame = playgroundFrame(page, 'Table');
    await expectStyled(frame, '.data-table', 'position', 'relative');
    await expect(frame).toHaveScreenshot('table-playground-light.png', { stylePath: STICKY_HEADER_CSS });
  });

  test('sombre', async ({ page }) => {
    await page.goto('/fr/features/table');
    const frame = playgroundFrame(page, 'Table');
    await expectStyled(frame, '.data-table', 'position', 'relative');
    await toggleFrameTheme(frame);
    await expect(frame).toHaveScreenshot('table-playground-dark.png', { stylePath: STICKY_HEADER_CSS });
  });
});

test.describe('StatCard (playground)', () => {
  test('clair', async ({ page }) => {
    await page.goto('/fr/components/stat-card');
    const frame = playgroundFrame(page, 'StatCard');
    await expect(frame).toHaveScreenshot('stat-card-playground-light.png', { stylePath: STICKY_HEADER_CSS });
  });

  test('sombre', async ({ page }) => {
    await page.goto('/fr/components/stat-card');
    const frame = playgroundFrame(page, 'StatCard');
    await toggleFrameTheme(frame);
    await expect(frame).toHaveScreenshot('stat-card-playground-dark.png', { stylePath: STICKY_HEADER_CSS });
  });
});

/** Waits for the card to have both its data and its stylesheet. */
async function expectCriterionReady(frame: Locator) {
  await expect(frame).toContainText('Croissance du PIB');
  await expectStyled(frame, '.criterion-card', 'display', 'flex');
}

test.describe('CriterionMenu (playground)', () => {
  test('clair', async ({ page }) => {
    await page.goto('/fr/features/criterion-menu');
    const frame = playgroundFrame(page, 'CriterionMenu');
    await expectCriterionReady(frame);
    await expect(frame).toHaveScreenshot('criterion-menu-playground-light.png', { stylePath: STICKY_HEADER_CSS });
  });

  test('sombre', async ({ page }) => {
    await page.goto('/fr/features/criterion-menu');
    const frame = playgroundFrame(page, 'CriterionMenu');
    await expectCriterionReady(frame);
    await toggleFrameTheme(frame);
    await expect(frame).toHaveScreenshot('criterion-menu-playground-dark.png', { stylePath: STICKY_HEADER_CSS });
  });
});
