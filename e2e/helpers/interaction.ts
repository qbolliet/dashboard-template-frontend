import type { Locator } from '@playwright/test';
import { expect } from '@playwright/test';

// =================================================================
// INTERACTION — clic réessayé jusqu'à un effet observable
// =================================================================
// Partagé par toutes les specs : un chrome qui vient de s'hydrater, ou un composant qui
// sort d'un `<Suspense>`, peut ignorer le premier clic.

/**
 * Clicks an element and retries until an observable effect shows up.
 *
 * Le premier clic porté sur un composant qui vient de sortir d'un `<Suspense>` (import
 * paresseux) ou de s'hydrater peut arriver avant que React n'ait raccroché ses
 * gestionnaires — constaté empiriquement (échoue une fois sur trois environ, jamais avec
 * une erreur Playwright puisque l'élément EST cliquable, juste sans effet). Sûr à
 * réessayer partout où l'action est idempotente ou où recliquer une cible déjà dans le
 * bon état est sans effet (ex. sélectionner un onglet déjà actif).
 *
 * @param locator - Element to click.
 * @param verify - Assertion proving the click took effect; must carry its OWN short
 *   `timeout`, sinon `toPass` n'a jamais de second essai (l'assertion web-first
 *   réessaierait seule pendant 5 s par défaut).
 */
export async function clickUntil(locator: Locator, verify: () => Promise<void>): Promise<void> {
  await expect(async () => {
    await locator.click();
    await verify();
  }).toPass({ timeout: 10_000 });
}
