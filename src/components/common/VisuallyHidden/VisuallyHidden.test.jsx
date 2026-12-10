import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import VisuallyHidden from './VisuallyHidden';

afterEach(cleanup);

describe('VisuallyHidden — className', () => {
    it('appends the caller className to visually-hidden', () => {
        render(<VisuallyHidden className="extra" data-testid="v">Texte</VisuallyHidden>);
        const el = screen.getByTestId('v');
        expect(el).toHaveClass('visually-hidden');
        expect(el).toHaveClass('extra');
    });

    it('keeps visually-hidden alone without a caller className', () => {
        render(<VisuallyHidden data-testid="v">Texte</VisuallyHidden>);
        expect(screen.getByTestId('v').className).toBe('visually-hidden');
    });
});
