import type { Browser, Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { clickUntil } from './interaction';

// =================================================================
// DRAPEAUX DU SÉLECTEUR DE LANGUE — routage, mesure, repli
// =================================================================
// Partagé par les specs du sélecteur de langue de chaque projet
// (e2e/<projet>/language-switcher.spec.ts) : le même composant est monté dans le header
// du site et, dans le dépôt template, dans le playground de la documentation.
//
// ⚠️ Pourquoi on ne suppose pas qu'une « <img alt=""> en échec n'est pas peinte » : ce
// n'est vrai que d'une image sans dimensions imposées. Dès que le CSS fixe `width`/
// `height` (ici 100 % de la pastille), Chromium réserve la boîte et y peint l'icône
// d'image cassée, alt vide ou non. Et `naturalWidth === 0` ne prouve rien dans l'autre
// sens : une image cassée a naturalWidth 0 ET est peinte. On vérifie donc ce qui compte
// vraiment — ce que l'utilisateur VOIT : `elementFromPoint` au centre du repli (une
// image `visibility: hidden` est ignorée par ce test de pointage, une image cassée
// peinte ne l'est pas) et la visibilité calculée de l'<img>.

const FLAG_URL = '**/flagcdn.com/**';

// Drapeau factice servi quand on veut une ligne de base DÉTERMINISTE sans dépendre du
// réseau réel : 3×2 comme les vrais, donc même rapport d'aspect.
const FAKE_FLAG_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="20" viewBox="0 0 30 20">' +
  '<rect width="30" height="20" fill="#2a6cb0"/></svg>';

const LOCAL_FLAG_URL = '**/flags/**';

// served        : fichiers locaux réels + faux drapeau CDN (ligne de base déterministe)
// cdn-blocked   : flagcdn.com injoignable, fichiers locaux servis
// local-missing : fichiers locaux en 404, flagcdn.com servi
// all-blocked   : fichiers locaux ET flagcdn.com injoignables
export type Mode = 'served' | 'cdn-blocked' | 'local-missing' | 'all-blocked';

/** Routes the local flag files and flagcdn.com according to `mode`. */
export async function routeFlags(page: Page, mode: Mode): Promise<void> {
  const cdnUp = mode === 'served' || mode === 'local-missing';
  await page.route(FLAG_URL, (route) =>
    cdnUp
      ? route.fulfill({ status: 200, contentType: 'image/svg+xml', body: FAKE_FLAG_SVG })
      : route.abort('connectionrefused'),
  );
  if (mode === 'all-blocked') {
    await page.route(LOCAL_FLAG_URL, (route) => route.abort('connectionrefused'));
  } else if (mode === 'local-missing') {
    await page.route(LOCAL_FLAG_URL, (route) => route.fulfill({ status: 404, body: 'not found' }));
  }
}

interface ChipReport {
  country: string;
  fallbackVisible: boolean;
  fallbackOnTop: boolean;
  imgState: 'absent' | 'hidden' | 'visible';
  rect: [number, number, number, number];
}

/** Reads, for each flag chip under `root`, what the user actually sees. */
export async function readChips(root: Locator): Promise<ChipReport[]> {
  return root.locator('.lang-switch-flag').evaluateAll((chips) =>
    chips.map((chip) => {
      // `elementFromPoint` ne répond QUE pour un point visible dans la fenêtre (null
      // sinon) : un playground bas dans la page, ou une option au-delà de la hauteur
      // du menu, serait sinon jugé « recouvert » à tort.
      chip.scrollIntoView({ block: 'center', inline: 'center' });
      const fallback = chip.querySelector('.lang-switch-flag-fallback') as HTMLElement;
      const img = chip.querySelector('img');
      const box = fallback.getBoundingClientRect();
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      const style = img ? getComputedStyle(img) : null;
      const chipBox = chip.getBoundingClientRect();
      // Coordonnées RELATIVES à la racine du sélecteur : le défilement ci-dessus déplace
      // la page, pas la pastille dans son composant — c'est cela qu'on compare.
      const origin = (chip.closest('.lang-switch') as HTMLElement).getBoundingClientRect();

      return {
        country: fallback.textContent ?? '',
        fallbackVisible: getComputedStyle(fallback).visibility !== 'hidden' && box.width > 0,
        // Le repli est « au sommet » quand rien de peint ne le recouvre : ni l'<img>
        // visible, ni son icône d'image cassée (qui appartient à l'<img>).
        fallbackOnTop: top !== null && !(top instanceof HTMLImageElement),
        imgState: !img
          ? 'absent'
          : style!.visibility === 'hidden' || style!.display === 'none' || Number(style!.opacity) === 0
            ? 'hidden'
            : 'visible',
        rect: [chipBox.x - origin.x, chipBox.y - origin.y, chipBox.width, chipBox.height] as [number, number, number, number],
      };
    }),
  );
}

/**
 * Waits until the switcher's own stylesheet is applied.
 *
 * Le CSS du composant est un morceau chargé À LA DEMANDE avec le playground : WebKit
 * (`next dev`) peint le composant un instant AVANT son arrivée. Mesurer à ce moment
 * ne dirait rien — pastille non arrondie, image qui n'est pas encore cachée par sa règle.
 * `overflow: hidden` (pastille ronde) est posé par FlagChip.scss et par aucun autre style.
 */
export async function stylesApplied(root: Locator): Promise<void> {
  await expect(root.locator('.lang-switch-flag').first()).toHaveCSS('overflow', 'hidden');
}

/** Opens the menu of a switcher and waits for its options. */
export async function openMenu(root: Locator): Promise<Locator> {
  const button = root.getByRole('button', { expanded: false }).first();
  const listbox = root.getByRole('listbox');
  await clickUntil(button, () => expect(listbox).toBeVisible({ timeout: 1_000 }));
  return listbox;
}

/** Bounding boxes of every element matched, relative to its switcher root, rounded to avoid sub-pixel noise. */
export async function boxes(locator: Locator): Promise<number[][]> {
  return locator.evaluateAll((els) =>
    els.map((el) => {
      const b = el.getBoundingClientRect();
      const o = (el.closest('.lang-switch') as HTMLElement).getBoundingClientRect();
      return [b.x - o.x, b.y - o.y, b.width, b.height].map((n) => Math.round(n * 2) / 2);
    }),
  );
}

/**
 * Asserts the country-code fallback: with the local flag files AND flagcdn.com unreachable, every
 * chip shows its country code instead of Chromium's broken-image icon, without moving
 * the button, the options or the chips.
 *
 * @param browser - Playwright browser (one fresh context per pass, see below).
 * @param baseURL - The project's base URL, passed on to the fresh contexts.
 * @param path - Page hosting the switcher.
 * @param locate - Locates the switcher root once the page is loaded.
 */
export async function expectFlagFallback(
  browser: Browser,
  baseURL: string | undefined,
  path: string,
  locate: (page: Page) => Locator,
): Promise<void> {
  // Un CONTEXTE par passe, pas une page rechargée : WebKit sert un drapeau déjà vu
  // depuis son cache mémoire sans repasser par `page.route`, de sorte que la passe
  // « bloquée » aurait peint le faux drapeau de la passe précédente et ne prouverait
  // rien. Un contexte neuf a un cache vide ; on lui redonne les options du projet.
  const open = async (mode: Mode) => {
    const context = await browser.newContext({ baseURL, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await routeFlags(page, mode);
    await page.goto(path, { waitUntil: 'networkidle' });
    return { context, page };
  };

  // --- Ligne de base : drapeaux servis -----------------------------------------
  const served = await open('served');
  const root = locate(served.page);
  await expect(root).toBeVisible();
  await stylesApplied(root);

  const buttonServed = await boxes(root.getByRole('button'));
  const chipsServedButton = await readChips(root);
  await openMenu(root);
  const optionsServed = await boxes(root.getByRole('option'));
  const chipsServedMenu = await readChips(root.getByRole('listbox'));

  // Sanity : sans blocage, l'image EST peinte — sinon le test ne prouverait rien.
  await expect(async () => {
    expect((await readChips(root)).every((chip) => chip.imgState === 'visible')).toBe(true);
  }).toPass({ timeout: 5_000 });
  expect(chipsServedButton.length).toBeGreaterThan(0);
  expect(chipsServedMenu.length).toBeGreaterThan(1);

  // --- Même page, fichiers locaux ET flagcdn.com abandonnés ----------------------------------------
  await served.context.close();
  const blocked = await open('all-blocked');
  const blockedRoot = locate(blocked.page);
  await expect(blockedRoot).toBeVisible();
  await stylesApplied(blockedRoot);

  // Même ORDRE de mesure que la ligne de base : readChips fait défiler le menu, ce qui
  // décalerait les options mesurées après lui.
  const buttonBlocked = await boxes(blockedRoot.getByRole('button'));
  const chipsButton = await readChips(blockedRoot);
  await openMenu(blockedRoot);
  const optionsBlocked = await boxes(blockedRoot.getByRole('option'));
  const chipsMenu = await readChips(blockedRoot.getByRole('listbox'));

  // Bouton ET toutes les options.
  for (const [where, chips] of [['bouton', chipsButton], ['options', chipsMenu]] as const) {
    expect(chips.length, `pastilles du ${where}`).toBeGreaterThan(0);

    for (const chip of chips) {
      const label = `${where} ${chip.country}`;
      expect(chip.country, `${label} : texte de repli`).toMatch(/^[A-Z]{2}$/);
      expect(chip.fallbackVisible, `${label} : repli visible`).toBe(true);
      expect(chip.fallbackOnTop, `${label} : repli non recouvert par l'image`).toBe(true);
      expect(chip.imgState, `${label} : image absente ou cachée`).not.toBe('visible');
    }
  }

  // Une image encore présente doit être cachée ET non chargée ; naturalWidth seul
  // ne suffit pas (cf. l'en-tête), mais il doit au moins confirmer l'échec.
  const stillMounted = await blockedRoot.locator('.lang-switch-flag img').evaluateAll((imgs) =>
    imgs.map((img) => (img as HTMLImageElement).naturalWidth),
  );
  for (const width of stillMounted) expect(width).toBe(0);

  // Aucun décalage : mêmes boîtes avec et sans blocage.
  expect(buttonBlocked, 'boîte du bouton').toEqual(buttonServed);
  expect(optionsBlocked, 'boîtes des options').toEqual(optionsServed);
  expect(chipsButton.map((chip) => chip.rect), 'pastille du bouton').toEqual(
    chipsServedButton.map((chip) => chip.rect),
  );
  expect(chipsMenu.map((chip) => chip.rect), 'pastilles des options').toEqual(
    chipsServedMenu.map((chip) => chip.rect),
  );

  await blocked.context.close();
}
