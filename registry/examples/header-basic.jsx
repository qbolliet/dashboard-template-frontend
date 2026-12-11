/**
 * En-tête et navigation du site
 *
 * `Header` choisit seul entre barre horizontale et barre latérale repliable
 * selon la profondeur de l'arbre qu'on lui passe. `resolveNavigationTree`
 * transforme les chemins relatifs du manifeste en chemins absolus.
 *
 * @item header
 * @item utils-navigation
 */

// Importation des modules
import Header from '@/features/header/components/Header/Header';
import { resolveNavigationTree } from '@/utils/navigation/resolveNavigationTree';

// Arbre de l'exemple, au format de `navigation.tree` dans config/site.config.json :
// chemins relatifs, libellés en chaînes simples. Un site passe le sien, aplati au
// préalable dans la langue de la page par `resolveLocalizedTree` (src/utils/i18n/).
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

const HeaderBasic = ({ locale, dictionary } = {}) => (
    <Header navigationData={navigationData} locale={locale} labels={dictionary} />
);

export default HeaderBasic;
