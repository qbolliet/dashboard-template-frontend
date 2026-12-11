// Importation des modules
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CalendarMonth from './CalendarMonth';

// =================================================================
// TEST — CalendarMonth : Début/Fin selon firstDayOfWeek, navigation bornée, focus
// =================================================================
// Juin 2026 : le 1er est un lundi. Le mercredi 10 tombe donc en colonne 2 (semaine
// commençant le lundi) ou 3 (semaine commençant le dimanche).

afterEach(cleanup);

// Le parent détient le mois affiché, comme TypeAwareInput
const Harness = ({ initial = { year: 2026, month: 5 }, onSelect = () => {}, ...props }) => {
  const [year, setYear] = useState(initial.year);
  const [month, setMonth] = useState(initial.month);
  return (
    <>
      <button type="button">avant</button>
      <CalendarMonth
        year={year}
        month={month}
        onYearChange={setYear}
        onMonthChange={setMonth}
        onSelect={onSelect}
        {...props}
      />
    </>
  );
};

// Jour portant le point d'arrêt du Tab (roving tabindex)
const tabStops = () => [...document.querySelectorAll('button.calendar__day')]
  .filter((b) => b.getAttribute('tabindex') === '0');

// Place le focus sur le jour `n` du mois affiché
const focusDayButton = (n) => {
  const button = [...document.querySelectorAll('button.calendar__day')].find((b) => b.textContent === String(n));
  act(() => button.focus());
};

const focusedDay = () => document.activeElement.textContent;

describe('CalendarMonth — Début/Fin', () => {
  it('goes to Monday and Sunday when the week starts on Monday', async () => {
    const user = userEvent.setup();
    render(<Harness selected={new Date(2026, 5, 10)} firstDayOfWeek={1} />);
    focusDayButton(10);
    await user.keyboard('{Home}');
    expect(focusedDay()).toBe('8');
    await user.keyboard('{End}');
    expect(focusedDay()).toBe('14');
  });

  it('goes to Sunday and Saturday when the week starts on Sunday', async () => {
    const user = userEvent.setup();
    render(<Harness selected={new Date(2026, 5, 10)} firstDayOfWeek={0} />);
    focusDayButton(10);
    await user.keyboard('{Home}');
    expect(focusedDay()).toBe('7');
    await user.keyboard('{End}');
    expect(focusedDay()).toBe('13');
  });

  it('stays within the displayed month', async () => {
    const user = userEvent.setup();
    // Le 1er juin est le premier jour d'une semaine commençant le lundi ; le 30 est un mardi
    render(<Harness selected={new Date(2026, 5, 30)} firstDayOfWeek={1} />);
    focusDayButton(30);
    await user.keyboard('{End}');
    expect(focusedDay()).toBe('30');
    await user.keyboard('{Home}');
    expect(focusedDay()).toBe('29');
  });

  it('stays within the selectable days of the month', async () => {
    const user = userEvent.setup();
    render(
      <Harness
        selected={new Date(2026, 5, 10)}
        minDate={new Date(2026, 5, 9)}
        maxDate={new Date(2026, 5, 12)}
      />,
    );
    focusDayButton(10);
    await user.keyboard('{Home}');
    expect(focusedDay()).toBe('9');
    await user.keyboard('{End}');
    expect(focusedDay()).toBe('12');
  });
});

describe('CalendarMonth — bornes', () => {
  const bounds = { minDate: new Date(2026, 2, 1), maxDate: new Date(2026, 5, 15) };

  it('keeps the focus and a tab stop on PageDown at the month of maxDate', async () => {
    const user = userEvent.setup();
    render(<Harness selected={new Date(2026, 5, 10)} {...bounds} />);
    focusDayButton(10);
    await user.keyboard('{PageDown}');
    expect(focusedDay()).toBe('10');
    expect(tabStops()).toHaveLength(1);
    expect(screen.getByRole('combobox', { name: 'Month' })).toHaveValue('5');
  });

  it('brings the tab stop back to the last selectable day when changing month', async () => {
    const user = userEvent.setup();
    render(<Harness initial={{ year: 2026, month: 4 }} selected={new Date(2026, 4, 25)} {...bounds} />);
    focusDayButton(25);
    await user.keyboard('{PageDown}');
    // Le 25 juin dépasse maxDate : le focus tombe sur le 15
    expect(screen.getByRole('combobox', { name: 'Month' })).toHaveValue('5');
    expect(focusedDay()).toBe('15');
    expect(tabStops()).toHaveLength(1);
  });

  it('keeps the focus when an arrow key reaches an out-of-bounds day', async () => {
    const user = userEvent.setup();
    render(<Harness selected={new Date(2026, 5, 15)} {...bounds} />);
    focusDayButton(15);
    await user.keyboard('{ArrowRight}');
    expect(focusedDay()).toBe('15');
    await user.keyboard('{ArrowDown}');
    expect(focusedDay()).toBe('15');
    // Le mois n'a pas bougé
    expect(screen.getByRole('combobox', { name: 'Month' })).toHaveValue('5');
  });

  it('crosses into the previous month with the arrow keys while it stays in bounds', async () => {
    const user = userEvent.setup();
    render(<Harness selected={new Date(2026, 5, 1)} {...bounds} />);
    focusDayButton(1);
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('combobox', { name: 'Month' })).toHaveValue('4');
    expect(focusedDay()).toBe('31');
  });

  it('reaches a day with Tab from outside the calendar', async () => {
    const user = userEvent.setup();
    render(<Harness selected={new Date(2026, 5, 10)} {...bounds} />);
    await user.click(screen.getByText('avant'));
    for (let i = 0; i < 6 && !document.activeElement.classList.contains('calendar__day'); i += 1) {
      await user.tab();
    }
    expect(document.activeElement.classList.contains('calendar__day')).toBe(true);
    expect(focusedDay()).toBe('10');
  });

  it('still has a tab stop when today and the selection are out of bounds', () => {
    render(<Harness minDate={new Date(2026, 5, 20)} maxDate={new Date(2026, 5, 25)} />);
    expect(tabStops()).toHaveLength(1);
    expect(tabStops()[0].textContent).toBe('20');
  });

  it('disables the next button at the last month and keeps it in the DOM', () => {
    render(<Harness {...bounds} />);
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeEnabled();
  });

  it('disables the previous button at the first month', () => {
    render(<Harness initial={{ year: 2026, month: 2 }} {...bounds} />);
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next month' })).toBeEnabled();
  });

  it('disables the out-of-bounds months of the month selector', () => {
    render(<Harness {...bounds} />);
    const options = [...screen.getByRole('combobox', { name: 'Month' }).querySelectorAll('option')];
    expect(options.map((o) => o.disabled)).toEqual([
      true, true, false, false, false, false, true, true, true, true, true, true,
    ]);
  });

  it('moves the displayed month into bounds when the chosen year has no such month', async () => {
    const user = userEvent.setup();
    render(
      <Harness
        initial={{ year: 2027, month: 0 }}
        minDate={new Date(2026, 2, 1)}
        maxDate={new Date(2027, 5, 30)}
      />,
    );
    await user.selectOptions(screen.getByRole('combobox', { name: 'Year' }), '2026');
    expect(screen.getByRole('combobox', { name: 'Year' })).toHaveValue('2026');
    expect(screen.getByRole('combobox', { name: 'Month' })).toHaveValue('2');
  });

  it('does not select an out-of-bounds day', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Harness selected={new Date(2026, 5, 15)} onSelect={onSelect} {...bounds} />);
    focusDayButton(15);
    await user.keyboard('{ArrowRight}{Enter}');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0]).toEqual(new Date(2026, 5, 15));
  });
});

describe('CalendarMonth — mois sans jour sélectionnable imposé par le parent', () => {
  // Août 2026 alors que maxDate est le 10 juillet
  const props = { initial: { year: 2026, month: 7 }, maxDate: new Date(2026, 6, 10) };

  it('renders no day button and gives the tab stop to the grid', () => {
    render(<Harness {...props} />);
    expect(document.querySelectorAll('button.calendar__day')).toHaveLength(0);
    expect(screen.getByRole('grid')).toHaveAttribute('tabindex', '0');
  });

  it('leaves the empty month with PageUp from the grid', async () => {
    const user = userEvent.setup();
    render(<Harness {...props} />);
    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('grid'));
    await user.keyboard('{PageUp}');
    expect(screen.getByRole('combobox', { name: 'Month' })).toHaveValue('6');
    expect(focusedDay()).toBe('10');
  });
});
