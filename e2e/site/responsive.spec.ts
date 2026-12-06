import { test } from '@playwright/test';
import { siteRoutes } from '../helpers/routes';
import { RESPONSIVE_WIDTHS, expectNoHorizontalOverflow } from '../helpers/checks';

// =================================================================
// RESPONSIVE — aucune route ne défile horizontalement sur petit écran
// =================================================================
// Itère sur les mêmes routes que smoke.spec.ts. La largeur de référence est 375 px ;
// RESPONSIVE_WIDTHS=320,768 permet de rejouer la suite à d'autres largeurs.

for (const width of RESPONSIVE_WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const path of siteRoutes()) {
      test(path, async ({ page }) => {
        await expectNoHorizontalOverflow(page, path);
      });
    }
  });
}
