import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

// =================================================================
// CONTRÔLES DE ROUTE — partagés par les projets de playwright.config.ts
// =================================================================
// Chaque projet est servi par son propre serveur : il a donc sa propre spec de fumée et
// sa propre spec responsive (e2e/<projet>/), qui itèrent sur SES routes. Le contrôle
// lui-même est écrit une fois, ici.

/** Viewport widths of the responsive suite: 375 px by default, `RESPONSIVE_WIDTHS=320,768` to replay others. */
export const RESPONSIVE_WIDTHS = (process.env.RESPONSIVE_WIDTHS ?? '375').split(',').map(Number);

/**
 * Loads a route and asserts it rendered cleanly: HTTP success, no console error, no
 * uncaught exception and no failed request.
 *
 * @param page - Target page.
 * @param path - Route to load, relative to the project's `baseURL`.
 */
export async function expectCleanLoad(page: Page, path: string): Promise<void> {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => {
    pageErrors.push(error.message);
  });
  page.on('requestfailed', (request) => {
    // Une requête coupée par la navigation suivante (prefetch en vol) n'est pas
    // un échec réseau : le test suivant navigue déjà ailleurs.
    if (request.failure()?.errorText === 'net::ERR_ABORTED') return;
    failedRequests.push(`${request.method()} ${request.url()} — ${request.failure()?.errorText}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`);
  });

  const response = await page.goto(path, { waitUntil: 'networkidle' });

  expect(response?.ok(), `réponse HTTP pour ${path}`).toBeTruthy();
  expect(consoleErrors, `erreurs console sur ${path}`).toEqual([]);
  expect(pageErrors, `exceptions non interceptées sur ${path}`).toEqual([]);
  expect(failedRequests, `requêtes en échec sur ${path}`).toEqual([]);
}

/**
 * Loads a route and asserts the document does not scroll horizontally.
 *
 * Mesure document.documentElement.scrollWidth contre clientWidth : un débordement d'un
 * seul enfant élargit la page entière.
 *
 * @param page - Target page, already sized to the width under test.
 * @param path - Route to load, relative to the project's `baseURL`.
 */
export async function expectNoHorizontalOverflow(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: 'networkidle' });

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  expect(scrollWidth, `débordement horizontal sur ${path}`).toBeLessThanOrEqual(clientWidth);
}
