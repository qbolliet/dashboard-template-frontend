'use client';

/**
 * Lire le thème dans un composant
 *
 * `useTheme` donne le thème actif et les actions qui le changent. Utile pour un composant
 * qui dessine sur un canvas et ne peut pas se contenter des variables CSS.
 *
 * @item theme
 */

// Importation des modules
import { useSyncExternalStore } from 'react';
import ThemeToggleButton from '@/features/theme/components/ThemeToggleButton/ThemeToggleButton';
import { useTheme } from '@/features/theme/hooks/useTheme';

// Le serveur rend toujours le thème clair : le thème réel ne s'écrit dans le HTML qu'une
// fois le composant hydraté.
const subscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);

const ThemeToggleUseTheme = ({ dictionary } = {}) => {
  const { theme } = useTheme();
  const hydrated = useHydrated();

  return (
    <>
      <p>Thème actif : <code>{hydrated ? theme : '…'}</code></p>
      <ThemeToggleButton labels={dictionary?.theme} />
    </>
  );
};

export default ThemeToggleUseTheme;
