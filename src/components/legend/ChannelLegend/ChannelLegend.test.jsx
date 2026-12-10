import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ChannelLegend from './ChannelLegend';

afterEach(cleanup);

const groups = [
    { channel: 'color', label: 'Pays', items: [{ key: 'France', color: 'red' }, { key: 'Italie', color: 'blue' }] },
];

describe('ChannelLegend — focus clavier', () => {
    it('calls onHover with the key on focus and with null on blur', async () => {
        const onHover = vi.fn();
        render(<ChannelLegend groups={groups} onHover={onHover} />);

        await userEvent.tab();
        expect(screen.getByRole('button', { name: 'France' })).toHaveFocus();
        expect(onHover).toHaveBeenLastCalledWith('France', groups[0]);

        await userEvent.tab();
        expect(onHover).toHaveBeenCalledWith(null, groups[0]);
        expect(onHover).toHaveBeenLastCalledWith('Italie', groups[0]);
    });

    it('fades the other items of the group while one is highlighted', () => {
        render(<ChannelLegend groups={groups} hovered="France" />);
        expect(screen.getByRole('button', { name: 'Italie' })).toHaveClass('legend--faded');
        expect(screen.getByRole('button', { name: 'France' })).not.toHaveClass('legend--faded');
    });
});
