import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import SkipLink from './SkipLink';

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    document.body.innerHTML = '';
});

const setup = (props) => {
    document.body.insertAdjacentHTML('beforeend', '<main id="main-content"></main>');
    return render(<SkipLink href="#main-content" {...props}>Passer</SkipLink>);
};

describe('SkipLink — onClick de l\'appelant', () => {
    it('calls the caller onClick, then still moves focus to the target', async () => {
        vi.useFakeTimers();
        const onClick = vi.fn();
        setup({ onClick });
        fireEvent.click(screen.getByRole('link'));
        await act(async () => { vi.advanceTimersByTime(150); });
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(document.getElementById('main-content')).toHaveFocus();
    });

    it('skips the focus move when the caller prevents default', async () => {
        vi.useFakeTimers();
        setup({ onClick: (e) => e.preventDefault() });
        fireEvent.click(screen.getByRole('link'));
        await act(async () => { vi.advanceTimersByTime(150); });
        expect(document.getElementById('main-content')).not.toHaveFocus();
    });
});
