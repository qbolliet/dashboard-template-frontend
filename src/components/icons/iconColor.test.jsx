import { readFileSync } from 'node:fs';
import path from 'node:path';
import { compileString } from 'sass';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import CloseIcon from './CloseIcon/CloseIcon';
import HamburgerIcon from './HamburgerIcon/HamburgerIcon';

// Vitest n'applique pas les .scss importés : on compile ceux des icônes et on les injecte
// pour que getComputedStyle voie la vraie cascade.
const compile = (name) =>
    compileString(readFileSync(path.resolve(__dirname, name, `${name}.scss`), 'utf8')).css;

let style;
beforeAll(() => {
    style = document.createElement('style');
    style.textContent = ['CloseIcon', 'HamburgerIcon'].map(compile).join('\n');
    document.head.appendChild(style);
});
afterAll(() => style.remove());
afterEach(cleanup);

describe.each([
    ['CloseIcon', CloseIcon, 'close-icon'],
    ['HamburgerIcon', HamburgerIcon, 'hamburger-icon'],
])('%s — couleur', (name, Icon, block) => {
    it('inherits the color of its container', () => {
        const { container } = render(
            <span style={{ color: 'rgb(200, 30, 40)' }}>
                <Icon />
            </span>,
        );
        const svg = container.querySelector('svg');

        // Sans `variant`, aucune classe de couleur : seule la taille est posée.
        expect(svg.getAttribute('class')).toBe(`${block} ${block}--normal`);
        expect(getComputedStyle(svg).color).toBe('rgb(200, 30, 40)');
        svg.querySelectorAll('rect').forEach((rect) => {
            expect(rect.getAttribute('fill')).toBe('currentColor');
        });
    });

    it('only reads global color tokens', () => {
        const colorTokens = [...compile(name).matchAll(/hsl\(var\((--[\w-]+)/g)].map((m) => m[1]);

        expect(colorTokens.length).toBeGreaterThan(0);
        colorTokens.forEach((token) => expect(token).toMatch(/^--color-/));
    });
});
