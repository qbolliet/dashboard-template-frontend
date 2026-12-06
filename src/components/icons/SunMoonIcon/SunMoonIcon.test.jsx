import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import SunMoonIcon from './SunMoonIcon';

afterEach(cleanup);

describe('SunMoonIcon — masque du croissant', () => {
    it('gives each instance its own mask id, referenced by its own disc', () => {
        const { container } = render(
            <>
                <SunMoonIcon />
                <SunMoonIcon />
            </>,
        );

        const icons = [...container.querySelectorAll('svg.sun-and-moon')];
        expect(icons).toHaveLength(2);

        const ids = icons.map((icon) => icon.querySelector('mask').id);
        expect(ids[0]).toBeTruthy();
        expect(ids[0]).not.toBe(ids[1]);

        // Chaque disque pointe vers le masque de SA propre icône : c'est ce qui garantit
        // que l'icône d'un cadre d'aperçu ne prend pas la forme de celle du header.
        icons.forEach((icon, index) => {
            expect(icon.querySelector('circle.sun').getAttribute('mask')).toBe(`url(#${ids[index]})`);
        });
    });
});
