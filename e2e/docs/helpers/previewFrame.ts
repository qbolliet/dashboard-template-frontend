import type { Locator, Page, PageAssertionsToHaveScreenshotOptions } from '@playwright/test';
import { expect } from '@playwright/test';
import path from 'node:path';
import { clickUntil } from '../../helpers/interaction';

// Masque le bandeau collant de la doc pendant les captures — cf. le fichier CSS.
const STICKY_HEADER_CSS = path.join(__dirname, 'screenshot.css');

// Réexporté pour les specs de la documentation, qui l'importent d'ici avec les autres
// helpers de cadre.
export { clickUntil };

// =================================================================
// CADRES D'APERÇU — <ComponentPlayground> et <ComponentPreview>
// =================================================================
// Les deux composants partagent <PreviewFrame> (src/features/docs/components/
// PreviewFrame/PreviewFrame.jsx) : un <figure> avec son PROPRE bouton de bascule
// clair/sombre (`.doc-preview-frame__theme`), qui pose `data-theme` sur CE
// conteneur plutôt que sur <html>. C'est ce qui rend la régression visuelle
// possible sans toucher au thème du site — chaque composant se bascule seul.
//
// ComponentPlayground étiquette son cadre `Rendu — ${scaffold.component}`
// (le nom du composant, stable). ComponentPreview étiquette le sien
// `Aperçu — ${titre de l'exemple}` (prose française tirée du JSDoc de tête de
// registry/examples/*.jsx) — d'où playgroundFrame() qui matche le nom exact et
// previewFrame() qui matche un extrait du titre.

/** Locates a `<ComponentPlayground name="…">`'s preview frame, once its Suspense has resolved. */
export function playgroundFrame(page: Page, componentName: string): Locator {
  return page.getByRole('figure', { name: `Rendu — ${componentName}`, exact: true });
}

/**
 * Locates a `<ComponentPreview name="…">`'s preview frame by a substring of its example title.
 * The frame is named in the page language (`Aperçu — …` on /fr, `Preview — …` on /en); the
 * title itself comes from the example's header and is never translated.
 */
export function previewFrame(page: Page, titleSubstring: string): Locator {
  return page.getByRole('figure', { name: new RegExp(`(?:Aperçu|Preview) — .*${titleSubstring}`) });
}

/**
 * Flips a preview frame's own theme toggle and waits for `data-theme` to settle.
 *
 * Le clic est réessayé (`toPass`) plutôt que tiré une seule fois : le composant sous
 * le cadre vient de sortir d'un `<Suspense>` (import paresseux du schéma de playground
 * ou de l'exemple de registry), et un clic tiré pendant cette toute première fenêtre
 * peut atteindre le DOM avant que React n'y ait raccroché ses gestionnaires — observé
 * en pratique (clic sans effet, sans erreur Playwright). Une nouvelle tentative après
 * échec est sûre ici : le bouton est un bascule à deux états, donc toute tentative qui
 * a réellement basculé fait immédiatement passer l'assertion.
 *
 * @param frame - Frame locator, as returned by `playgroundFrame`/`previewFrame`.
 */
export async function toggleFrameTheme(frame: Locator): Promise<void> {
  const before = await frame.getAttribute('data-theme');
  const button = frame.getByRole('button', { name: /Thème de l.aperçu/ });

  await expect(async () => {
    await button.click();
    // Timeout interne COURT et explicite : sans lui, cette assertion web-first réessaie
    // pour son propre compte pendant 5 s par défaut avant d'échouer, et `toPass` n'obtient
    // jamais de second essai dans son propre budget.
    await expect(frame).not.toHaveAttribute('data-theme', before ?? '', { timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
}

/** Clicks a `role="tab"` by its accessible name and waits for it to become selected. */
export async function clickTab(frame: Locator, tabName: string): Promise<void> {
  const tab = frame.getByRole('tab', { name: tabName });
  await clickUntil(tab, () => expect(tab).toHaveAttribute('aria-selected', 'true', { timeout: 1_000 }));
}

/**
 * Waits until a component's own stylesheet is actually applied inside a frame.
 *
 * Le CSS d'un composant chargé paresseusement peut arriver APRÈS son balisage : le cadre
 * passe alors par un état « balisage nu » (sur `Table` : 1593 px de haut, `position:
 * static`) pendant 1 à 3 s sous charge, puis bascule d'un coup dans son état final
 * (640 px, `position: relative`). Cet état intermédiaire est lui-même stable, donc l'attente
 * intégrée à `toHaveScreenshot` ne l'écarte pas et peut le photographier. On attend un style
 * calculé qui ne peut venir QUE de la feuille du composant — un état observable, pas un délai.
 *
 * @param frame - Frame locator, as returned by `playgroundFrame`/`previewFrame`.
 * @param selector - Element inside the frame carrying the component's own styles.
 * @param property - Computed-style property that only the component stylesheet sets.
 * @param expected - Value that property takes once the stylesheet is applied.
 */
export async function expectStyled(
  frame: Locator,
  selector: string,
  property: string,
  expected: string,
): Promise<void> {
  const target = frame.locator(selector).first();
  await expect
    .poll(() => target.evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), property), {
      message: `${selector} doit porter ${property}: ${expected} (feuille de style du composant appliquée)`,
      timeout: 20_000,
    })
    .toBe(expected);
}

/**
 * Brings a frame to the top of the page content, so that its capture depends on the frame alone.
 *
 * Un cadre de la doc suit de la prose dont les hauteurs de ligne sont fractionnaires
 * (`1.6 × 16 px`…) : son origine tombe entre deux pixels (`top: 681.32`), et le
 * défilement qui l'amène à l'écran peut lui-même s'arrêter entre deux pixels. La capture
 * arrondit alors sa boîte et rastérise le texte à une phase sous-pixel qui dépend de TOUT
 * ce qui précède le cadre : réécrire un paragraphe au-dessus suffit à changer la hauteur
 * de l'image d'un pixel (échec immédiat, quelle que soit la tolérance) ou l'anticrénelage
 * de toute une colonne de chiffres. Recaler le cadre au pixel près (`translate`,
 * `top`/`left`) ne suffit pas : la mise en page interne garde la phase d'origine.
 *
 * On retire donc du flux (`display: none`) tout ce qui précède le cadre dans la colonne
 * de contenu (`<main>`) — à chaque niveau d'ancêtre, les frères précédents — puis on
 * remonte en haut de la page. Le cadre se place alors juste sous le chrome de la doc, à
 * une position fixée par ce seul chrome, sans défilement : la prose au-dessus n'a plus
 * d'effet sur l'image. La largeur du cadre ne change pas (même colonne). À appeler juste
 * avant la capture, une fois le contenu prêt et le thème basculé.
 *
 * @param frame - Frame locator, as returned by `playgroundFrame`/`previewFrame`.
 */
export async function isolateFrame(frame: Locator): Promise<void> {
  await frame.evaluate((el: HTMLElement) => {
    for (let node: HTMLElement | null = el; node && node.tagName !== 'MAIN'; node = node.parentElement) {
      for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
        (sibling as HTMLElement).style.setProperty('display', 'none', 'important');
      }
    }
    window.scrollTo(0, 0);
  });
}

/**
 * Captures a preview frame against its reference image, isolated at the top of the page
 * (cf. `isolateFrame`) and with the sticky docs header hidden.
 *
 * @param frame - Frame locator, as returned by `playgroundFrame`/`previewFrame`.
 * @param name - Reference image name.
 * @param options - Extra `toHaveScreenshot` options (merged over `stylePath`).
 */
export async function expectFrameScreenshot(
  frame: Locator,
  name: string,
  options: PageAssertionsToHaveScreenshotOptions = {},
): Promise<void> {
  await isolateFrame(frame);
  await expect(frame).toHaveScreenshot(name, { stylePath: STICKY_HEADER_CSS, ...options });
}
