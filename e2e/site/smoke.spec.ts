import { test } from '@playwright/test';
import { siteEntryRoute, siteRoutes } from '../helpers/routes';
import { expectCleanLoad } from '../helpers/checks';

// =================================================================
// FUMÉE — toute route se charge sans erreur console ni requête en échec
// =================================================================
// Itère sur les routes ISSUES du manifeste (config/site.config.json), dans toutes les
// langues — cf. e2e/helpers/routes.ts —, jamais sur une liste figée : un nœud de
// navigation ajouté étend cette suite au prochain run, sans toucher ce fichier.
// S'y ajoute la racine `/`, qui négocie la langue du visiteur puis redirige : elle
// n'appartient à aucune langue et ne figure donc pas dans le manifeste.

for (const path of [siteEntryRoute(), ...siteRoutes()]) {
  test(path, async ({ page }) => {
    await expectCleanLoad(page, path);
  });
}
