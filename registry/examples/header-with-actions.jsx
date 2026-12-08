'use client';

/**
 * En-tête avec sélecteur de langue
 *
 * `actions` reçoit des éléments que `Header` place à côté du bouton de thème. Ici un
 * `LanguageSwitcher` compact, dont le menu s'aligne à droite pour rester à l'écran.
 *
 * @item header
 * @item language-switcher
 * @item utils-navigation
 */

// Importation des modules
import Header from '@/features/header/components/Header/Header';
import { LanguageSwitcher } from '@/features/i18n/components/LanguageSwitcher';
import { resolveNavigationTree } from '@/utils/navigation/resolveNavigationTree';
import siteConfig from '@config/site.config.json';
import { resolveLocalizedTree } from '@/utils/i18n/resolveLocalized';
import { DEFAULT_LOCALE } from '@/i18n/config';

// Libellés du manifeste dans la langue par défaut (cf. header-basic)
const navigationData = resolveNavigationTree(
    resolveLocalizedTree(siteConfig.navigation.tree, DEFAULT_LOCALE, DEFAULT_LOCALE),
);

const HeaderWithActions = () => (
    <Header
        navigationData={navigationData}
        actions={<LanguageSwitcher compact menuAlign="right" />}
    />
);

export default HeaderWithActions;
