import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ThemeInitScript from './ThemeInitScript';
import { THEME_INIT_SCRIPT } from '@/features/theme/utils/themeInitScript';

describe('ThemeInitScript', () => {
    it('renders the init script inline, unescaped', () => {
        const html = renderToStaticMarkup(<ThemeInitScript />);
        expect(html).toBe(`<script>${THEME_INIT_SCRIPT}</script>`);
    });
});
