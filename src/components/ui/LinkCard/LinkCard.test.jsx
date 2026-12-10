import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import LinkCard from './LinkCard';

afterEach(cleanup);

const base = { image: '/a.png', title: 'Titre', description: 'Texte', link: '/x' };

describe('LinkCard — texte alternatif de l\'image', () => {
    it('renders a decorative image by default, so the title is read once', () => {
        const { container } = render(<LinkCard {...base} />);
        expect(container.querySelector('img')).toHaveAttribute('alt', '');
        expect(screen.getByRole('link')).toHaveAccessibleName(/Titre/);
    });

    it('uses imageAlt for an informative image', () => {
        render(<LinkCard {...base} imageAlt="Carte du monde" />);
        expect(screen.getByAltText('Carte du monde')).toBeInTheDocument();
    });
});
