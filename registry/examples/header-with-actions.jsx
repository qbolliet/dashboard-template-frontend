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

// Même arbre que l'exemple header-basic, au format de `navigation.tree` du manifeste.
const NAVIGATION_TREE = [
    { name: 'Accueil', path: '/', type: 'home' },
    {
        name: 'Comptabilité Nationale',
        path: '/comptabilite-nationale',
        type: 'indicator_group',
        children: [
            {
                name: 'France',
                path: '/france',
                type: 'indicator_group',
                children: [
                    { name: 'PIB', path: '/pib', type: 'indicator' },
                    { name: 'Consommation', path: '/consommation', type: 'indicator' },
                ],
            },
            {
                name: 'Allemagne',
                path: '/allemagne',
                type: 'indicator_group',
                children: [
                    { name: 'PIB', path: '/pib', type: 'indicator' },
                    { name: 'Consommation', path: '/consommation', type: 'indicator' },
                ],
            },
        ],
    },
    {
        name: 'Finances Publiques',
        path: '/finances-publiques',
        type: 'indicator_group',
        children: [
            { name: 'Recettes Publiques', path: '/recettes-publiques', type: 'indicator' },
            { name: 'Dépenses Publiques', path: '/depenses-publiques', type: 'indicator' },
        ],
    },
    { name: 'À propos', path: '/about', type: 'content' },
];

const navigationData = resolveNavigationTree(NAVIGATION_TREE);

const HeaderWithActions = ({ locale, dictionary } = {}) => (
    <Header
        locale={locale}
        labels={dictionary}
        navigationData={navigationData}
        actions={<LanguageSwitcher compact menuAlign="right" labels={dictionary?.localeSwitcher} />}
    />
);

export default HeaderWithActions;
