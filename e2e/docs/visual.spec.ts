import { test, expect } from '@playwright/test';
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
// « Header » a deux variantes structurelles distinctes (barre horizontale / rail
// latéral, choisies par Header.jsx selon `navigationType`, jamais par une prop
// pilotable — cf. docs/playgrounds/header.jsx). La TOPBAR est capturée ici, sur le
// playground de docs/content/fr/features/header.mdx (qui hérite du défaut 'topbar') ; la
// SIDEBAR l'est sur le vrai chrome du site, dans e2e/site/visual.spec.ts.
//
// Les cadres de <ComponentPlayground>/<ComponentPreview> portent leur PROPRE bascule
// clair/sombre (`.doc-preview-frame__theme`, cf. e2e/docs/helpers/previewFrame.ts) : on
// clique CE bouton plutôt que de changer le thème du site.

test.describe('Header — topbar (playground)', () => {
  test('clair', async ({ page }) => {
    await page.goto('/fr/features/header');
    const frame = playgroundFrame(page, 'Header');
    await expect(frame).toHaveScreenshot('header-topbar-light.png');
  });

  test('sombre', async ({ page }) => {
    await page.goto('/fr/features/header');
    const frame = playgroundFrame(page, 'Header');
    await toggleFrameTheme(frame);
    await expect(frame).toHaveScreenshot('header-topbar-dark.png');
  });
});

test.describe('Chart (playground)', () => {
  test('clair', async ({ page }) => {
    await page.goto('/fr/features/chart');
    const frame = playgroundFrame(page, 'Chart');
    await expect(frame).toHaveScreenshot('chart-playground-light.png', { stylePath: STICKY_HEADER_CSS });
  });

  test('sombre', async ({ page }) => {
    await page.goto('/fr/features/chart');
    const frame = playgroundFrame(page, 'Chart');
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

test.describe('CriterionMenu (playground)', () => {
  test('clair', async ({ page }) => {
    await page.goto('/fr/features/filter');
    const frame = playgroundFrame(page, 'CriterionMenu');
    await expect(frame).toHaveScreenshot('criterion-menu-playground-light.png', { stylePath: STICKY_HEADER_CSS });
  });

  test('sombre', async ({ page }) => {
    await page.goto('/fr/features/filter');
    const frame = playgroundFrame(page, 'CriterionMenu');
    await toggleFrameTheme(frame);
    await expect(frame).toHaveScreenshot('criterion-menu-playground-dark.png', { stylePath: STICKY_HEADER_CSS });
  });
});
