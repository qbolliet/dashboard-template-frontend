import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Tabs from './Tabs/Tabs';
import TabList from './TabList/TabList';
import Tab from './Tab/Tab';

afterEach(cleanup);

const setup = (props) => render(
    <Tabs defaultValue="a">
        <TabList label="Onglets" {...props}>
            <Tab value="a">A</Tab>
            <Tab value="b">B</Tab>
        </TabList>
    </Tabs>,
);

describe('TabList — onKeyDown de l\'appelant', () => {
    it('calls the caller onKeyDown and keeps arrow navigation', async () => {
        const onKeyDown = vi.fn();
        setup({ onKeyDown });
        await userEvent.tab();
        await userEvent.keyboard('{ArrowRight}');
        expect(onKeyDown).toHaveBeenCalled();
        expect(screen.getByRole('tab', { name: 'B' })).toHaveFocus();
    });

    it('disables arrow navigation when the caller prevents default', async () => {
        setup({ onKeyDown: (e) => e.preventDefault() });
        await userEvent.tab();
        await userEvent.keyboard('{ArrowRight}');
        expect(screen.getByRole('tab', { name: 'A' })).toHaveFocus();
    });
});
