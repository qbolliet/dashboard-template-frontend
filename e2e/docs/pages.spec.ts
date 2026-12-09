import { test, expect, type Locator, type Page } from '@playwright/test';
import { setSiteTheme } from '../helpers/theme';
import { toggleFrameTheme } from './helpers/previewFrame';

// =================================================================
// SECTION PAGES — mise en page large et <PagePreview>
// =================================================================
// Les pages de la section Pages déclarent `layout: wide` : le sommaire disparaît et la
// colonne de contenu s'élargit (DocsShell.scss, par `:has()`). Leur <PagePreview> montre une
// page complète dans un cadre au thème local, défilant à hauteur fixe, avec son code replié
// dessous. Sur la page de détail, un seul filtre pilote le graphique ET le tableau.

/**
 * Locates the `<PagePreview>` frame of a page, by the example title.
 *
 * @param page - Page under test.
 * @param title - Title of the registry example (first line of its header comment).
 * @returns The frame locator.
 */
function pageFrame(page: Page, title: string): Locator {
  return page.getByRole('figure', { name: `Aperçu de la page — ${title}`, exact: true });
}

/**
 * Lists the series named in the legend of the chart shown in a frame.
 *
 * @param frame - The preview frame.
 * @returns The legend entries, in order.
 */
async function legendEntries(frame: Locator): Promise<string[]> {
  return frame.getByRole('complementary').getByRole('button').allTextContents();
}

/**
 * Lists the distinct values of the « Pays » column of the table shown in a frame.
 *
 * @param frame - The preview frame.
 * @returns The countries present in the loaded rows.
 */
async function tableCountries(frame: Locator): Promise<string[]> {
  return frame.locator('table').evaluate((table) => {
    const headers = [...table.querySelectorAll('thead th')].map((th) => th.textContent?.trim() ?? '');
    const column = headers.findIndex((text) => text.startsWith('Pays'));
    const values = [...table.querySelectorAll('tbody tr')].map((tr) => tr.children[column]?.textContent?.trim());
    return [...new Set(values)].filter(Boolean) as string[];
  });
}

test.describe('section Pages — /fr/pages/detail', () => {
  test.beforeEach(async ({ page }) => {
    await setSiteTheme(page, 'light');
    await page.goto('/fr/pages/detail', { waitUntil: 'networkidle' });
  });

  test('la mise en page large masque le sommaire et élargit la colonne', async ({ page }) => {
    await expect(page.locator('.docs-prose')).toHaveAttribute('data-layout', 'wide');
    await expect(page.locator('.docs-shell__toc')).toBeHidden();

    // 57.5rem + 14rem = 71.5rem, soit 1144 px à 16 px par rem.
    const width = await page.locator('.docs-shell__main').evaluate((el) => getComputedStyle(el).maxWidth);
    expect(width).toBe('1144px');
  });

  test("l'aperçu défile dans son cadre, et son thème reste local", async ({ page }) => {
    const frame = pageFrame(page, 'Page de détail');
    const viewport = frame.locator('.docs-page-preview__viewport');

    await expect(viewport).toBeVisible();
    const { clientHeight, scrollHeight } = await viewport.evaluate((el) => ({
      clientHeight: el.clientHeight,
      scrollHeight: el.scrollHeight,
    }));
    expect(scrollHeight).toBeGreaterThan(clientHeight);

    await toggleFrameTheme(frame);
    await expect(frame).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test("le code est replié sous l'aperçu, avec sa commande d'installation", async ({ page }) => {
    const details = page.locator('.docs-page-preview__code');
    await expect(details).not.toHaveAttribute('open', '');

    await page.getByText('Code de la page', { exact: true }).click();
    await expect(details).toHaveAttribute('open', '');
    await expect(details.getByText(/npx shadcn@latest add .*\/r\/page-detail\.json/)).toBeVisible();
    await expect(details.getByText('registry/examples/page-detail.jsx')).toBeVisible();
  });

  test('un seul filtre pilote le graphique et le tableau', async ({ page }) => {
    // Fenêtre plus haute que le cadre (48rem) : les listes du menu s'ouvrent sous leur
    // champ, et une option hors de la fenêtre ne peut pas être cliquée.
    await page.setViewportSize({ width: 1440, height: 900 });
    const frame = pageFrame(page, 'Page de détail');

    // État initial : trois pays dans la légende du graphique.
    await expect.poll(() => legendEntries(frame), { timeout: 20_000 }).toEqual(['Allemagne', 'France', 'Italie']);

    // Le cadre en haut de la fenêtre, et sa zone défilante revenue en haut : le menu de
    // filtres et ses listes déroulantes sont alors entièrement visibles.
    await frame.evaluate((el) => {
      el.scrollIntoView({ block: 'start' });
      el.querySelector('.docs-page-preview__viewport')?.scrollTo(0, 0);
    });

    // Critère « Pays IN France », par le menu.
    const variable = frame.getByRole('combobox', { name: 'Filtrer les options' }).first();
    await variable.click();
    await variable.pressSequentially('Pays');
    await page.getByRole('option', { name: 'Pays', exact: true }).click();

    await frame.getByRole('combobox', { name: 'Filtrer country' }).click();
    await page.getByRole('option', { name: 'France', exact: true }).click();
    await page.keyboard.press('Escape');

    // Le graphique ne trace plus que la France…
    await expect.poll(() => legendEntries(frame), { timeout: 10_000 }).toEqual(['France']);

    // … et le tableau n'affiche plus que ses lignes.
    await frame.getByRole('tab', { name: 'Données' }).click();
    await expect.poll(() => tableCountries(frame), { timeout: 10_000 }).toEqual(['France']);

    // L'état vit au-dessus des onglets : revenir au graphique garde le filtre.
    await frame.getByRole('tab', { name: 'Graphique' }).click();
    await expect.poll(() => legendEntries(frame), { timeout: 10_000 }).toEqual(['France']);
  });
});

test.describe('section Pages — les quatre aperçus se rendent', () => {
  const PAGES = [
    { path: '/fr/pages/home', title: "Page d'accueil" },
    { path: '/fr/pages/summary', title: 'Page de synthèse' },
    { path: '/fr/pages/section', title: "Page d'accueil de section" },
    { path: '/fr/pages/detail', title: 'Page de détail' },
  ];

  for (const { path, title } of PAGES) {
    test(`${path} montre son exemple sans erreur`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      await page.goto(path, { waitUntil: 'networkidle' });
      await expect(pageFrame(page, title).locator('h1').first()).toBeVisible();
      expect(errors).toEqual([]);
    });
  }
});
