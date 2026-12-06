import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ThemeProvider from '@/features/theme/providers/ThemeProvider';
import ThemeScope from '@/features/theme/providers/ThemeScope';
import ThemeToggleButton from './ThemeToggleButton';

// React ne prend en compte `act` que si cet indicateur est posé.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Un ThemeScope sous le fournisseur : le bouton bascule un état local, sans écrire sur
// <html> ni lancer les minuteurs de transition globaux, qui n'ont rien à voir ici.
const renderButton = () => render(
    <ThemeProvider>
        <ThemeScope>
            <ThemeToggleButton />
        </ThemeScope>
    </ThemeProvider>,
);

beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    });
    document.documentElement.setAttribute('data-theme', 'light');
    window.localStorage.clear();
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('ThemeToggleButton — retour visuel du clic', () => {
    it.each([
        ['a pointer click', (button) => fireEvent.click(button)],
        ['the Enter key', (button) => fireEvent.keyDown(button, { key: 'Enter' })],
        ['the Space key', (button) => fireEvent.keyDown(button, { key: ' ' })],
    ])('keeps theme-toggle--clicked for 150 ms after %s', async (_, activate) => {
        renderButton();
        vi.useFakeTimers();
        const button = screen.getByRole('button');

        act(() => activate(button));

        // Le même geste a changé `isTransitioning`, donc `className` : la classe doit
        // survivre à ce rendu (elle était effacée quand elle était posée à la main).
        expect(button.classList.contains('theme-toggle--clicked')).toBe(true);
        expect(button.classList.contains('theme-toggle--transitioning')).toBe(true);

        await act(async () => {
            await vi.advanceTimersByTimeAsync(149);
        });
        expect(button.classList.contains('theme-toggle--clicked')).toBe(true);

        await act(async () => {
            await vi.advanceTimersByTimeAsync(1);
        });
        expect(button.classList.contains('theme-toggle--clicked')).toBe(false);
    });

    it('restarts the 150 ms window on a quick second activation', async () => {
        renderButton();
        vi.useFakeTimers();
        const button = screen.getByRole('button');

        act(() => fireEvent.keyDown(button, { key: 'Enter' }));
        await act(async () => {
            await vi.advanceTimersByTimeAsync(100);
        });
        act(() => fireEvent.keyDown(button, { key: 'Enter' }));

        // 100 ms après le second geste, le premier minuteur (150 ms) aurait déjà retiré
        // la classe s'il n'avait pas été annulé.
        await act(async () => {
            await vi.advanceTimersByTimeAsync(100);
        });
        expect(button.classList.contains('theme-toggle--clicked')).toBe(true);

        await act(async () => {
            await vi.advanceTimersByTimeAsync(50);
        });
        expect(button.classList.contains('theme-toggle--clicked')).toBe(false);
    });

    it('applies the class only to the button that was activated', () => {
        render(
            <ThemeProvider>
                <ThemeScope><ThemeToggleButton /></ThemeScope>
                <ThemeScope><ThemeToggleButton /></ThemeScope>
            </ThemeProvider>,
        );
        const [first, second] = screen.getAllByRole('button');

        act(() => fireEvent.click(second));

        expect(second.classList.contains('theme-toggle--clicked')).toBe(true);
        expect(first.classList.contains('theme-toggle--clicked')).toBe(false);
    });

    it('renders no stray space in the class attribute at rest', () => {
        renderButton();
        expect(screen.getByRole('button').getAttribute('class')).toBe('theme-toggle');
    });
});
