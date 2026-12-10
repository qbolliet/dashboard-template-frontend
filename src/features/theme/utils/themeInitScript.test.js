import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_INIT_SCRIPT, buildThemeInitScript } from './themeInitScript';
import { THEME_STORAGE_KEY } from './themeStore';

const mockSystemTheme = (dark) => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: dark });
};

// Exécute le texte du script comme le ferait le navigateur dans le <head>.
const run = (source) => new Function(source)();

beforeEach(() => {
    document.documentElement.removeAttribute('data-theme');
    window.localStorage.clear();
    mockSystemTheme(false);
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe('THEME_INIT_SCRIPT', () => {
    it('applies the theme stored under THEME_STORAGE_KEY', () => {
        window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
        run(THEME_INIT_SCRIPT);
        expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });

    it('falls back to the system preference when nothing valid is stored', () => {
        window.localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
        mockSystemTheme(true);
        run(THEME_INIT_SCRIPT);
        expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });

    it('prefers the stored choice over the system preference', () => {
        window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
        mockSystemTheme(true);
        run(THEME_INIT_SCRIPT);
        expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    });

    it('never throws when localStorage is unavailable', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        expect(() => run(THEME_INIT_SCRIPT)).not.toThrow();
    });
});

describe('buildThemeInitScript', () => {
    it('reads the given key, quoted as a string literal', () => {
        window.localStorage.setItem('my "theme"', 'dark');
        run(buildThemeInitScript('my "theme"'));
        expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });
});
