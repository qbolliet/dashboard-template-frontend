'use client';

/**
 * En-tête avec callback de clic sur la navigation
 *
 * `onNavigationItemClick` est un point d'extension : la navigation elle-même
 * reste gérée par `next/link` (Header pose le `href`), ce callback est prévu
 * pour brancher de la logique ANNEXE au clic — analytics, notifications, etc.
 * `resolveNavigationTree` transforme les chemins relatifs du manifeste en
 * chemins absolus, comme dans `header-basic`.
 *
 * @item header
 * @item utils-navigation
 */

// Importation des modules
import { useState } from 'react';
import Header from '@/features/header/components/Header/Header';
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

const HeaderWithClickHandler = ({ locale, dictionary } = {}) => {
    const [lastClicked, setLastClicked] = useState(null);

    /**
     * Handle a click on a navigation item.
     *
     * Ici, on se contente d'afficher le dernier élément cliqué pour rendre l'effet
     * visible dans l'exemple. Un usage réel brancherait plutôt des analytics ou des
     * notifications à cet endroit.
     *
     * @param {Object} item - The clicked navigation item.
     */
    const handleNavigationClick = (item) => {
        setLastClicked(item.name);
    };

    return (
        <>
            <Header
                navigationData={navigationData}
                onNavigationItemClick={handleNavigationClick}
                locale={locale}
                labels={dictionary}
            />
            <p>Dernier élément cliqué : {lastClicked ?? '—'}</p>
        </>
    );
};

export default HeaderWithClickHandler;
