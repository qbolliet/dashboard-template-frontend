import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StatCard from './StatCard';

afterEach(cleanup);

describe('StatCard — gestionnaires clavier de l\'appelant', () => {
    it('calls the caller onKeyDown and still activates on Enter', async () => {
        const onClick = vi.fn();
        const onKeyDown = vi.fn();
        render(<StatCard title="Ventes" value={12} onClick={onClick} onKeyDown={onKeyDown} />);
        await userEvent.tab();
        await userEvent.keyboard('{Enter}');
        expect(onKeyDown).toHaveBeenCalled();
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('does not activate when the caller prevents default', async () => {
        const onClick = vi.fn();
        render(<StatCard title="Ventes" value={12} onClick={onClick} onKeyDown={(e) => e.preventDefault()} />);
        await userEvent.tab();
        await userEvent.keyboard('{Enter}');
        expect(onClick).not.toHaveBeenCalled();
    });
});
