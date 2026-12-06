import { act, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import ThemeProvider, { useTheme } from './ThemeProvider';
import ThemeScope from './ThemeScope';

// React ne prend en compte `act` que si cet indicateur est posé.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Boîtes partagées : chaque sondeur y publie son contexte dans un effet (pas d'écriture
// pendant le rendu, cf. règle react-hooks/globals), les tests les relisent.
const probes = { site: null, scope: null };

const Probe = ({ name }) => {
    const context = useTheme();
    useEffect(() => {
        probes[name] = context;
    });
    return <p data-testid={name}>{context.theme}</p>;
};

const App = () => (
    <ThemeProvider>
        <Probe name="site" />
        <ThemeScope>
            <Probe name="scope" />
        </ThemeScope>
    </ThemeProvider>
);

beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    });
    document.documentElement.setAttribute('data-theme', 'light');
    window.localStorage.clear();
    probes.site = null;
    probes.scope = null;
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('ThemeScope', () => {
    it('follows the site theme until one of its own actions is called', async () => {
        document.documentElement.setAttribute('data-theme', 'dark');
        render(<App />);

        expect(screen.getByTestId('scope').textContent).toBe('dark');
        expect(probes.scope.isDark).toBe(true);
    });

    it('returns its local state through useTheme() after a toggle', () => {
        render(<App />);

        act(() => probes.scope.toggleTheme());

        expect(screen.getByTestId('scope').textContent).toBe('dark');
        expect(probes.scope.isDark).toBe(true);
        // La page, elle, n'a pas bougé.
        expect(screen.getByTestId('site').textContent).toBe('light');
    });

    it('never writes to <html>, <body> or localStorage', async () => {
        render(<App />);
        vi.useFakeTimers();

        act(() => probes.scope.toggleTheme());
        // Au-delà des minuteurs de ThemeProvider (50 ms puis 300 ms) : si le scope
        // déléguait au fournisseur global, l'attribut aurait changé ici.
        await act(async () => {
            await vi.advanceTimersByTimeAsync(400);
        });

        expect(document.documentElement.dataset.theme).toBe('light');
        expect(document.body.classList.contains('theme-transitioning')).toBe(false);
        expect(window.localStorage.getItem('theme')).toBeNull();
        expect(window.localStorage.getItem('theme-manual')).toBeNull();
    });

    it('two toggles in the same event bring the scope back to where it started', () => {
        render(<App />);

        act(() => {
            probes.scope.toggleTheme();
            probes.scope.toggleTheme();
        });

        expect(screen.getByTestId('scope').textContent).toBe('light');
    });

    it('setTheme pins a value, syncWithSystemTheme follows the site again', async () => {
        render(<App />);

        act(() => probes.scope.setTheme('dark'));
        expect(screen.getByTestId('scope').textContent).toBe('dark');

        act(() => probes.scope.syncWithSystemTheme());
        expect(screen.getByTestId('scope').textContent).toBe('light');
    });

    it('drops its local choice when the site theme changes', async () => {
        render(<App />);
        vi.useFakeTimers();

        // Page claire, cadre basculé en sombre.
        act(() => probes.scope.toggleTheme());
        expect(screen.getByTestId('scope').textContent).toBe('dark');

        // La page passe en sombre : le cadre l'est déjà, et son choix est oublié.
        act(() => probes.site.toggleTheme());
        await act(async () => {
            await vi.advanceTimersByTimeAsync(400);
        });
        expect(screen.getByTestId('site').textContent).toBe('dark');
        expect(screen.getByTestId('scope').textContent).toBe('dark');

        // La page revient en clair : le cadre suit, au lieu de retrouver son ancien choix.
        act(() => probes.site.toggleTheme());
        await act(async () => {
            await vi.advanceTimersByTimeAsync(400);
        });
        expect(screen.getByTestId('site').textContent).toBe('light');
        expect(screen.getByTestId('scope').textContent).toBe('light');
    });

    it('aligns a frame toggled against the site on the next site toggle', async () => {
        document.documentElement.setAttribute('data-theme', 'dark');
        render(<App />);
        vi.useFakeTimers();

        // Page sombre, cadre basculé en clair.
        act(() => probes.scope.toggleTheme());
        expect(screen.getByTestId('scope').textContent).toBe('light');

        // Page sombre → claire, puis claire → sombre : le cadre suit les deux fois.
        act(() => probes.site.toggleTheme());
        await act(async () => {
            await vi.advanceTimersByTimeAsync(400);
        });
        expect(screen.getByTestId('scope').textContent).toBe('light');

        act(() => probes.site.toggleTheme());
        await act(async () => {
            await vi.advanceTimersByTimeAsync(400);
        });
        expect(screen.getByTestId('scope').textContent).toBe('dark');

        // Un nouveau choix local reste possible après l'alignement.
        act(() => probes.scope.toggleTheme());
        expect(screen.getByTestId('scope').textContent).toBe('light');
        expect(screen.getByTestId('site').textContent).toBe('dark');
    });

    it('keeps following a site toggle while it has no local choice', async () => {
        render(<App />);
        vi.useFakeTimers();

        act(() => probes.site.toggleTheme());
        await act(async () => {
            await vi.advanceTimersByTimeAsync(60);
        });

        expect(document.documentElement.dataset.theme).toBe('dark');
        expect(screen.getByTestId('scope').textContent).toBe('dark');
    });
});
