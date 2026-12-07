import { test, expect } from '@playwright/test';
import { playgroundFrame, clickUntil } from './helpers/previewFrame';

// =================================================================
// GABARIT DES PAGES COMPOSANTS — /fr/components/stat-card en référence
// =================================================================
// Ce que le gabarit des pages Composants et Features promet, vérifié dans un vrai navigateur :
//
//   - la ligne d'installation, tirée du frontmatter `registryItem`, est visible et
//     copiable (le presse-papiers reçoit la commande exacte) ;
//   - les contrôles de playground sont de vrais interrupteurs (`role="switch"`) et le code
//     généré les suit : décocher « Icône » retire la prop `icon` ET son import ;
//   - chaque <UseCase> devient un h3 de la page ET une entrée du sommaire, avec la même
//     ancre (même slugify dans le script d'index et dans le composant).
//
// L'URL du registry n'est pas figée ici : elle vient de REGISTRY_BASE_URL au moment du
// build. Seule la fin `/r/stat-card.json` est stable.

const PAGE = '/fr/components/stat-card';

test.describe('Page composant — ligne d’installation', () => {
  test('la commande shadcn de l’item est affichée et se copie telle quelle', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(PAGE);

    const header = page.locator('.docs-page-header');
    const command = header.locator('.docs-page-header__install code');
    await expect(command).toHaveText(/^npx shadcn@latest add \S+\/r\/stat-card\.json$/);

    const copy = header.getByRole('button', { name: "Copier la commande d'installation" });
    // Réessayé : un clic tiré avant l'hydratation du bouton n'a aucun effet.
    await clickUntil(copy, () =>
      expect(header.getByRole('button', { name: 'Code copié' })).toBeVisible({ timeout: 1_000 }),
    );
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toBe(await command.innerText());
  });
});

test.describe('Page composant — playground', () => {
  test('l’interrupteur « Icône » retire la prop icon et son import du code généré', async ({ page }) => {
    await page.goto(PAGE);
    await expect(playgroundFrame(page, 'StatCard')).toBeVisible();

    const playground = page.locator('.doc-playground');
    const code = playground.locator('.doc-code code');
    const icon = playground.getByRole('switch', { name: 'Icône' });

    await expect(icon).toHaveAttribute('aria-checked', 'true');
    await expect(code).toContainText('icon={<UsersIcon />}');
    await expect(code).toContainText("import { UsersIcon } from '@/components/icons';");

    await clickUntil(icon, () => expect(icon).toHaveAttribute('aria-checked', 'false', { timeout: 1_000 }));
    await expect(code).not.toContainText('icon=');
    await expect(code).not.toContainText('UsersIcon');
    // Le code reste un fichier complet : composant nommé et export par défaut.
    await expect(code).toContainText('const StatCardDemo = () =>');
    await expect(code).toContainText('export default StatCardDemo;');
  });
});

test.describe('Page composant — usages', () => {
  // Le sommaire latéral n'est rendu qu'en très grand écran : sous ce seuil (dont les
  // 1280 px par défaut de « Desktop Chrome »), il sort de l'arbre d'accessibilité.
  test.use({ viewport: { width: 1440, height: 900 } });

  test('chaque <UseCase> est un h3 de la page et une entrée du sommaire, à la même ancre', async ({ page }) => {
    await page.goto(PAGE);

    const titles = await page.locator('.docs-use-case__title').allInnerTexts();
    expect(titles.length).toBeGreaterThanOrEqual(6);

    const toc = page.getByRole('navigation', { name: 'Sommaire de la page' });
    for (const title of titles) {
      const heading = page.getByRole('heading', { level: 3, name: title, exact: true });
      const id = await heading.getAttribute('id');
      expect(id).toBeTruthy();
      await expect(toc.getByRole('link', { name: title, exact: true })).toHaveAttribute('href', `#${id}`);
    }
  });
});
