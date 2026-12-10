import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Tooltip from './Tooltip';

afterEach(cleanup);

describe('Tooltip — aria-describedby', () => {
    it('keeps the trigger own aria-describedby and appends the bubble id', async () => {
        render(
            <Tooltip content="Aide">
                <button type="button" aria-describedby="hint">Action</button>
            </Tooltip>,
        );
        await userEvent.tab();
        const bubble = screen.getByRole('tooltip');
        expect(screen.getByRole('button')).toHaveAttribute('aria-describedby', `hint ${bubble.id}`);
    });

    it('links the bubble alone when the trigger has no aria-describedby', async () => {
        render(
            <Tooltip content="Aide">
                <button type="button">Action</button>
            </Tooltip>,
        );
        await userEvent.tab();
        const bubble = screen.getByRole('tooltip');
        expect(screen.getByRole('button')).toHaveAttribute('aria-describedby', bubble.id);
    });
});
