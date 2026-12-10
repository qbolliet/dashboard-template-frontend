import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import Hero from './Hero';

afterEach(cleanup);

describe('Hero — style', () => {
    it('merges the caller style without dropping --hero-bg-image', () => {
        const { container } = render(
            <Hero title="T" description="D" ctaButton={{ text: 'Go', link: '/' }}
                backgroundImage="/bg.png" style={{ minHeight: '10px' }} />,
        );
        const root = container.querySelector('section.hero');
        expect(root.style.minHeight).toBe('10px');
        expect(root.style.getPropertyValue('--hero-bg-image')).toContain('/bg.png');
    });
});
