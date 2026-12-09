// Importation des modules
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TypeAwareInput from './TypeAwareInput';

// =================================================================
// TEST — TypeAwareInput : les deux mois du calendrier de plage restent consécutifs
// =================================================================

afterEach(cleanup);

const Range = (props) => {
  const [value, setValue] = useState('');
  return <TypeAwareInput inputType="date" dateMode="range" value={value} onChange={setValue} {...props} />;
};

// Mois et année affichés par chacun des deux calendriers, lus sur leurs sélecteurs
const displayed = () => screen.getAllByRole('grid').map((grid) => {
  const calendar = grid.closest('.calendar');
  return [
    Number(within(calendar).getByRole('combobox', { name: 'Mois' }).value),
    Number(within(calendar).getByRole('combobox', { name: 'Année' }).value),
  ];
});

describe('TypeAwareInput — calendrier de plage', () => {
  it('shows the second month right after the first, across a year boundary', async () => {
    const user = userEvent.setup();
    render(<Range value="15/01/2026" minDate={new Date(2020, 0, 1)} maxDate={new Date(2030, 0, 1)} />);
    await user.click(screen.getByRole('button', { name: 'Ouvrir le calendrier' }));
    expect(displayed()).toEqual([[0, 2026], [1, 2026]]);

    await user.click(screen.getByRole('button', { name: 'Mois précédent' }));
    expect(displayed()).toEqual([[11, 2025], [0, 2026]]);
  });

  it('moves the first month when the second one is changed', async () => {
    const user = userEvent.setup();
    render(<Range minDate={new Date(2020, 0, 1)} maxDate={new Date(2030, 0, 1)} />);
    await user.click(screen.getByRole('button', { name: 'Ouvrir le calendrier' }));
    const [, right] = screen.getAllByRole('grid').map((g) => g.closest('.calendar'));
    await user.selectOptions(within(right).getByRole('combobox', { name: 'Mois' }), '0');
    await user.click(within(right).getByRole('button', { name: 'Mois suivant' }));
    const [[leftMonth, leftYear], [rightMonth, rightYear]] = displayed();
    expect(rightMonth).toBe(1);
    expect(leftMonth).toBe(0);
    expect(leftYear).toBe(rightYear);
  });

  it('keeps both months inside the bounds', async () => {
    const user = userEvent.setup();
    render(<Range minDate={new Date(2026, 2, 1)} maxDate={new Date(2026, 5, 30)} />);
    await user.click(screen.getByRole('button', { name: 'Ouvrir le calendrier' }));
    // Ouverture sur un mois qui précède maxDate : le calendrier de droite est juin
    const [[leftMonth], [rightMonth]] = displayed();
    expect(rightMonth).toBe(leftMonth + 1);
    expect(rightMonth).toBeLessThanOrEqual(5);
    expect(leftMonth).toBeGreaterThanOrEqual(2);
  });
});
