'use client';

/**
 * Thème limité à une zone
 *
 * `ThemeScope` donne à une partie de la page son propre thème, sans toucher à `<html>` ni
 * au choix mémorisé. La zone porte elle-même `data-theme`, pour que les variables CSS
 * suivent.
 *
 * @item theme
 */

// Importation des modules
import { useSyncExternalStore } from 'react';
import ThemeScope from '@/features/theme/providers/ThemeScope';
import ThemeToggleButton from '@/features/theme/components/ThemeToggleButton/ThemeToggleButton';
import { useTheme } from '@/features/theme/hooks/useTheme';

// Le serveur rend toujours le thème clair : le thème réel ne s'écrit dans le HTML qu'une
// fois le composant hydraté.
const subscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);

// La zone lit le thème de SON périmètre : elle doit être rendue sous <ThemeScope>.
const Zone = ({ labels }) => {
  const { theme } = useTheme();
  const hydrated = useHydrated();

  return (
    <section
      data-theme={hydrated ? theme : undefined}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--spacing-lg)',
        padding: 'var(--spacing-xl)',
        border: '1px solid hsl(var(--color-border))',
        borderRadius: 'var(--border-radius-lg)',
        backgroundColor: 'hsl(var(--color-surface))',
        color: 'hsl(var(--color-text-primary))',
      }}
    >
      <ThemeToggleButton labels={labels} />
      <span>Cette zone a son propre thème.</span>
    </section>
  );
};

const ThemeToggleScope = ({ dictionary } = {}) => (
  <ThemeScope>
    <Zone labels={dictionary?.theme} />
  </ThemeScope>
);

export default ThemeToggleScope;
