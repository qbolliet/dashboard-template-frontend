import { test } from '@playwright/test';
import { docsRoutes } from './helpers/routes';
import { expectCleanLoad } from '../helpers/checks';

// =================================================================
// FUMÉE — toute route se charge sans erreur console ni requête en échec
// =================================================================
// Itère sur les routes ISSUES de l'index de documentation (docs/content/**.mdx) — cf.
// e2e/docs/helpers/routes.ts —, jamais sur une liste figée : une page ajoutée étend
// cette suite au prochain run, sans toucher ce fichier.

for (const path of docsRoutes()) {
  test(path, async ({ page }) => {
    await expectCleanLoad(page, path);
  });
}
