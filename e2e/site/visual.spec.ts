import { test, expect } from '@playwright/test';
import { setSiteTheme } from '../helpers/theme';
import fr from '../../src/i18n/dictionaries/fr';
import { DEFAULT_LOCALE } from '../../src/i18n/config';

// =================================================================
// RÉGRESSION VISUELLE — chrome du site, clair et sombre
// =================================================================
// Header.jsx choisit sa variante (barre horizontale / rail latéral) selon
// `navigationType`, jamais par une prop pilotable : il n'existe aucun playground pour le
// mode sidebar. On capture donc le VRAI chrome du site (config/site.config.json déclare
// `navigation.type` « sidebar » ou « auto »), sur la racine de la langue par défaut.
// La variante topbar est capturée par e2e/docs/visual.spec.ts. Procédure de
// régénération des instantanés : cf. e2e/README.md.
//
// Pas de cadre d'aperçu ici : le thème du site est semé avant navigation via
// `setSiteTheme`.

test.describe('Header — sidebar (chrome réel du site)', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(theme, async ({ page }) => {
      await setSiteTheme(page, theme);
      // Langue explicite : la racine du site négocie et redirige, ce qui ferait
      // dépendre l'instantané de la locale du navigateur d'exécution.
      await page.goto(`/${DEFAULT_LOCALE}`);

      await expect(page.locator('header.primary-header')).toHaveScreenshot(`header-sidebar-bar-${theme}.png`);

      // Le manifeste ne déclare aucune icône de nœud : NavigationSideBar.scss
      // masque alors complètement le rail replié (`--collapsed.--no-icons { width: 0 }`)
      // — comportement voulu, pas un défaut. La seule apparence capturable est donc la
      // sidebar OUVERTE, via son propre déclencheur. Le clic est réessayé pour la même
      // raison que clickUntil (cf. e2e/helpers/interaction.ts) : le chrome vient
      // tout juste de s'hydrater.
      const aside = page.locator('aside.navigation-sidebar');
      // Libellé lu dans le dictionnaire, pas recopié : une reformulation ne doit pas
      // casser un test de régression VISUELLE.
      const trigger = page.getByRole('button', { name: fr.header.toggleSidebar });
      await expect(async () => {
        await trigger.click();
        await expect(aside).toHaveClass(/navigation-sidebar--open/, { timeout: 500 });
      }).toPass({ timeout: 5_000 });

      await expect(aside).toHaveScreenshot(`header-sidebar-rail-${theme}.png`);
    });
  }
});
