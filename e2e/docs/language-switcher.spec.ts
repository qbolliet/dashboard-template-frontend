import { test, expect } from '@playwright/test';
import { playgroundFrame, clickUntil } from './helpers/previewFrame';
import { expectFlagFallback, openMenu, routeFlags } from '../helpers/flags';

// =================================================================
// LANGUAGESWITCHER — playground de la documentation
// =================================================================
// Ce que seul un vrai navigateur vérifie, sur /fr/features/language-switcher :
//
//   C5  — fichiers locaux ET flagcdn.com injoignables : le code pays remplace l'icône
//         d'image cassée de Chromium, sans décaler la mise en page (cf.
//         e2e/helpers/flags.ts pour la méthode de mesure).
//   C18 — `menuAlign="right"` colle le menu au bord droit du BOUTON, et le cadre
//         d'aperçu contient le menu ouvert (une seule barre de défilement, pas deux).
//   C17 — « Nombre de langues » se reflète dans le code généré.
//
// Le même composant monté dans le header du site est couvert par
// e2e/site/language-switcher.spec.ts.

const PLAYGROUND = '/fr/features/language-switcher';

test.describe('LanguageSwitcher — drapeaux injoignables, repli sur le code pays (C5)', () => {
  test("playground : fichier local et CDN injoignables, le code pays remplace l'image cassée, sans décalage", async ({ browser, baseURL }) => {
    await expectFlagFallback(browser, baseURL, PLAYGROUND, (page) =>
      playgroundFrame(page, 'LanguageSwitcher').locator('.lang-switch'),
    );
  });
});

test.describe('LanguageSwitcher — menu aligné à droite (C18)', () => {
  test('playground : le bord droit du menu colle à celui du bouton, sans double défilement', async ({ page }) => {
    await routeFlags(page, 'served');
    await page.goto(PLAYGROUND, { waitUntil: 'networkidle' });

    const frame = playgroundFrame(page, 'LanguageSwitcher');
    const section = frame.locator('.lang-switch');
    await expect(section).toBeVisible();

    // « Droite » : bouton à bascule du groupe « Alignement du menu » (aria-pressed).
    const right = page.getByRole('group', { name: /Alignement du menu/ }).getByRole('button', { name: 'Droite' });
    await clickUntil(right, () => expect(right).toHaveAttribute('aria-pressed', 'true', { timeout: 1_000 }));

    // La section enveloppe le BOUTON seul, pas le conteneur : sa largeur est celle du bouton.
    const sectionBox = await section.boundingBox();
    const buttonBox = await section.getByRole('button').boundingBox();
    expect(sectionBox!.width).toBeCloseTo(buttonBox!.width, 0);

    const listbox = await openMenu(section);
    const menuBox = await listbox.boundingBox();
    const buttonAfter = await section.getByRole('button').boundingBox();
    expect(menuBox!.x + menuBox!.width).toBeCloseTo(buttonAfter!.x + buttonAfter!.width, 0);

    // Le cadre contient le menu ouvert : ni défilement interne, ni menu qui en sort.
    const frameBox = await frame.boundingBox();
    expect(menuBox!.y + menuBox!.height).toBeLessThanOrEqual(frameBox!.y + frameBox!.height + 0.5);
    const overflow = await frame.evaluate((el) => ({
      y: el.scrollHeight - el.clientHeight,
      x: el.scrollWidth - el.clientWidth,
    }));
    expect(overflow.y, 'défilement vertical du cadre').toBeLessThanOrEqual(0);
    expect(overflow.x, 'défilement horizontal du cadre').toBeLessThanOrEqual(0);

    // Et la page elle-même n'a pas gagné de barre de défilement horizontale.
    const pageOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(pageOverflow).toBeLessThanOrEqual(0);
  });
});

test.describe('LanguageSwitcher — code généré (C17)', () => {
  test('« Nombre de langues » se reflète dans le code', async ({ page }) => {
    await routeFlags(page, 'served');
    await page.goto(PLAYGROUND, { waitUntil: 'networkidle' });

    const playground = page.getByRole('region', { name: 'Playground — LanguageSwitcher' });
    const code = playground.locator('pre');
    await expect(code).not.toContainText('languages=');

    const count = playground.getByRole('spinbutton', { name: 'Nombre de langues' });
    // Les flèches du champ (pas à pas) et non `fill` : sous WebKit, `fill` pose la valeur
    // d'un <input type="number"> sans que React ne reçoive le changement, et la
    // sélection de texte n'y est pas prise en charge — particularités de l'outil, pas du
    // composant. Les flèches déclenchent un vrai `input` dans les trois moteurs.
    const setCount = async (value: string) => {
      await count.focus();
      const steps = Number(value) - Number(await count.inputValue());
      for (let i = 0; i < Math.abs(steps); i += 1) await count.press(steps > 0 ? 'ArrowUp' : 'ArrowDown');
    };
    // Réessayé : la première saisie peut précéder l'accroche des gestionnaires React après
    // le `<Suspense>` du playground (même course que `clickUntil`, cf. e2e/helpers/interaction.ts) ;
    // `setCount` part de la valeur COURANTE, donc rejouer la même cible est sans effet.
    await expect(async () => {
      await setCount('3');
      await expect(code).toContainText('languages=', { timeout: 1_000 });
    }).toPass({ timeout: 10_000 });
    await expect(code).toContainText("code: 'es'");
    await expect(code).not.toContainText("code: 'de'");

    // Au-delà de huit, le composant accepte toute liste : le contrôle ne plafonne plus à 8.
    await setCount('10');
    await expect(playgroundFrame(page, 'LanguageSwitcher').locator('.lang-switch')).toBeVisible();
    await expect(code).toContainText('languages=');
    await expect(code.getByText('name:', { exact: false })).not.toHaveCount(0);

    await setCount('8');
    await expect(code).not.toContainText('languages=');
  });
});
