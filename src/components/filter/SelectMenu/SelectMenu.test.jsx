import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import SelectMenu from './SelectMenu';

const OPTIONS = [
  { value: 'in', label: 'dans' },
  { value: 'eq', label: 'égal à' },
];

// Contrôlé comme dans CriterionMenu : l'état vit chez le parent.
const Harness = ({ onChange, initial = [OPTIONS[0]], ...props }) => {
  const [value, setValue] = useState(initial);
  return (
    <SelectMenu
      options={OPTIONS}
      value={value}
      onChange={(next) => { onChange?.(next); setValue(next); }}
      {...props}
    />
  );
};

afterEach(cleanup);

describe('SelectMenu — clic dans le champ', () => {
  it('opens the list when the combobox input itself is clicked', () => {
    render(<Harness initial={[]} placeholder="Choisir" />);
    const input = screen.getByRole('combobox');
    expect(input).toHaveAttribute('aria-expanded', 'false');

    // Un vrai clic : mousedown (donne le focus, donc ouvre) puis click.
    fireEvent.mouseDown(input);
    fireEvent.focus(input);
    fireEvent.click(input);

    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('keeps the list open on a second click in the input', () => {
    render(<Harness initial={[]} />);
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.click(input);
    fireEvent.click(input);
    expect(input).toHaveAttribute('aria-expanded', 'true');
  });

  it('still toggles through the chevron', () => {
    render(<Harness initial={[]} />);
    const toggle = screen.getByRole('button', { name: /ouvrir la liste/i });
    fireEvent.click(toggle);
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('button', { name: /fermer la liste/i }));
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('SelectMenu — re-sélection de la valeur courante (single)', () => {
  const reclick = () => {
    fireEvent.click(screen.getByRole('button', { name: /ouvrir la liste/i }));
    fireEvent.click(screen.getByRole('option', { name: /dans/ }));
  };

  it('clears the value by default', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    reclick();
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('keeps the value when clearable is false', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} clearable={false} />);
    reclick();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('dans', { selector: '.select-single' })).toBeInTheDocument();
    // La liste se referme comme après n'importe quelle sélection.
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
  });

  it('still switches to another option when clearable is false', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} clearable={false} />);
    fireEvent.click(screen.getByRole('button', { name: /ouvrir la liste/i }));
    fireEvent.click(screen.getByRole('option', { name: /égal à/ }));
    expect(onChange).toHaveBeenCalledWith([OPTIONS[1]]);
  });
});

// =================================================================
// Périmètre (scopeFilters) — transport mock réel, panel macro
// =================================================================
// Seules les lignes d'Allemagne ont un PIB au-delà de 105 (fixtures/chartFactTable.js).
describe('SelectMenu — scopeFilters', () => {
  const gdpAbove = (min) => ({ children: [{ criterion: { variable: 'gdp', operation: 'GT', value: String(min) } }] });
  const FRANCE = { value: 'France', label: 'France' };

  // Cache SWR isolé : les réponses d'un test ne fuient pas dans le suivant
  const renderScoped = (props) => render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <Harness options={undefined} fieldName="country" allowMulti initial={[FRANCE]} {...props} />
    </SWRConfig>,
  );
  const open = () => fireEvent.click(screen.getByRole('button', { name: /ouvrir la liste/i }));
  const optionNames = () => screen.getAllByRole('option').map((o) => o.textContent);

  it('keeps an out-of-scope selection visible and selected, listed first (flat)', async () => {
    renderScoped({ grouped: false, scopeFilters: gdpAbove(105) });
    open();

    await waitFor(() => expect(optionNames()).toEqual(['Tout sélectionner', 'France', 'Allemagne']));
    expect(screen.getByRole('option', { name: 'France' })).toHaveAttribute('aria-selected', 'true');
    // Italie : hors périmètre et non choisie, absente
    expect(screen.queryByRole('option', { name: 'Italie' })).not.toBeInTheDocument();
    // Le tag reste là
    expect(screen.getByRole('button', { name: /retirer france/i })).toBeInTheDocument();
  });

  it('puts it under an « Hors périmètre » group in grouped mode', async () => {
    renderScoped({ grouped: true, scopeFilters: gdpAbove(105) });
    open();

    await waitFor(() => expect(screen.getByText('Union européenne')).toBeInTheDocument());
    const listbox = screen.getByRole('listbox');
    const rows = [...listbox.children].map((li) => li.textContent);
    expect(rows).toEqual(['Tout sélectionner', 'Hors périmètre', 'France', 'Union européenne', 'Allemagne']);
    expect(within(listbox).getByRole('option', { name: 'France' })).toHaveAttribute('aria-selected', 'true');
  });

  it('never drops the out-of-scope selection when selecting another value', async () => {
    const onChange = vi.fn();
    renderScoped({ grouped: false, scopeFilters: gdpAbove(105), onChange });
    open();

    await waitFor(() => expect(screen.getByRole('option', { name: 'Allemagne' })).toBeInTheDocument());
    fireEvent.click(screen.getByRole('option', { name: 'Allemagne' }));
    expect(onChange).toHaveBeenLastCalledWith([FRANCE, { value: 'Allemagne', label: 'Allemagne' }]);
  });

  it('shows the empty message for an empty scope, never the global options', async () => {
    renderScoped({ grouped: false, scopeFilters: gdpAbove(1000), initial: [] });
    open();

    await waitFor(() => expect(screen.getByText('Aucun résultat')).toBeInTheDocument());
    expect(screen.queryAllByRole('option')).toEqual([]);
  });

  it('adds nothing without a scope (behaviour unchanged)', async () => {
    renderScoped({ grouped: false, initial: [{ value: 'Espagne', label: 'Espagne' }] });
    open();

    await waitFor(() => expect(optionNames()).toEqual(['Tout sélectionner', 'France', 'Allemagne', 'Italie']));
  });
});

// =================================================================
// Fermeture quand le focus quitte le composant
// =================================================================
// Deux boutons encadrent le menu : Tab et Maj+Tab ont un endroit où aller.
describe('SelectMenu — fermeture au départ du focus', () => {
  const renderFramed = (props) => render(
    <>
      <button type="button">Avant</button>
      <Harness initial={[]} {...props} />
      <button type="button">Après</button>
    </>,
  );

  it('closes the list on Tab, and lets the focus move on', async () => {
    const user = userEvent.setup();
    renderFramed();
    const input = screen.getByRole('combobox');
    await user.click(input);
    expect(input).toHaveAttribute('aria-expanded', 'true');

    await user.tab();
    expect(screen.getByRole('button', { name: 'Après' })).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('closes the list on Shift+Tab', async () => {
    const user = userEvent.setup();
    renderFramed();
    const input = screen.getByRole('combobox');
    await user.click(input);

    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Avant' })).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the list when a script moves the focus elsewhere', async () => {
    const user = userEvent.setup();
    renderFramed();
    const input = screen.getByRole('combobox');
    await user.click(input);

    act(() => screen.getByRole('button', { name: 'Avant' }).focus());
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('selects the clicked option: the click does not close the list first', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFramed({ onChange });
    const input = screen.getByRole('combobox');
    await user.click(input);

    await user.click(screen.getByRole('option', { name: 'égal à' }));
    expect(onChange).toHaveBeenCalledWith([OPTIONS[1]]);
    // La sélection simple ferme la liste ; le focus est resté dans l'input
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveFocus();
  });

  it('keeps the list open across clicks in a multi-select', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFramed({ onChange, allowMulti: true });
    await user.click(screen.getByRole('combobox'));

    await user.click(screen.getByRole('option', { name: 'dans' }));
    await user.click(screen.getByRole('option', { name: 'égal à' }));
    expect(onChange).toHaveBeenLastCalledWith(OPTIONS);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('removes a tag with Enter on its button, even with the list open', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderFramed({ onChange, allowMulti: true, initial: [OPTIONS[0]] });
    await user.click(screen.getByRole('combobox'));
    await user.keyboard('{ArrowDown}');

    // Maj+Tab mène au bouton du tag, qui fait partie du composant
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Retirer dans' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});

// =================================================================
// États : chargement, erreur, liste vide
// =================================================================
describe('SelectMenu — chargement et erreur', () => {
  const openList = () => fireEvent.click(screen.getByRole('button', { name: /ouvrir la liste/i }));

  it('shows « Chargement… » and aria-busy while loading an empty list', () => {
    render(<Harness options={[]} initial={[]} loading />);
    openList();
    const listbox = screen.getByRole('listbox');
    expect(listbox).toHaveAttribute('aria-busy', 'true');
    expect(within(listbox).getByText('Chargement…')).toBeInTheDocument();
    expect(within(listbox).queryByText('Aucun résultat')).not.toBeInTheDocument();
  });

  it('keeps showing the options it has while loading, under aria-busy', () => {
    render(<Harness initial={[]} loading />);
    openList();
    const listbox = screen.getByRole('listbox');
    expect(listbox).toHaveAttribute('aria-busy', 'true');
    expect(within(listbox).getAllByRole('option')).toHaveLength(2);
    expect(within(listbox).queryByText('Chargement…')).not.toBeInTheDocument();
  });

  it('shows the error message, never « Aucun résultat »', () => {
    render(<Harness options={[]} initial={[]} error={new Error('panne')} />);
    openList();
    const listbox = screen.getByRole('listbox');
    expect(within(listbox).getByText('Impossible de charger les options.')).toBeInTheDocument();
    expect(within(listbox).queryByText('Aucun résultat')).not.toBeInTheDocument();
    expect(listbox).not.toHaveAttribute('aria-busy');
  });

  it('shows « Aucun résultat » for an empty list, outside loading and error', () => {
    render(<Harness options={[]} initial={[]} />);
    openList();
    const listbox = screen.getByRole('listbox');
    expect(within(listbox).getByText('Aucun résultat')).toBeInTheDocument();
    expect(listbox).not.toHaveAttribute('aria-busy');
  });

  it('reads the loading state of its own request (fieldName)', async () => {
    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <Harness options={undefined} fieldName="country" grouped={false} initial={[]} />
      </SWRConfig>,
    );
    openList();
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Chargement…')).toBeInTheDocument();

    await waitFor(() => expect(screen.getAllByRole('option').length).toBeGreaterThan(0));
    expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-busy');
    expect(screen.queryByText('Chargement…')).not.toBeInTheDocument();
  });

  it('translates both lines through labels', () => {
    render(<Harness options={[]} initial={[]} loading labels={{ loading: 'Loading…' }} />);
    openList();
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });
});

// =================================================================
// Nom accessible
// =================================================================
describe('SelectMenu — nom accessible', () => {
  it('is named by an external <label htmlFor> when given an id', () => {
    render(
      <>
        <label htmlFor="operation">Opération</label>
        <Harness id="operation" />
      </>,
    );
    const input = screen.getByLabelText('Opération');
    expect(input).toHaveAttribute('role', 'combobox');
    expect(input).not.toHaveAttribute('aria-label');
  });

  it('takes an explicit aria-label, even with an id', () => {
    render(<Harness id="operation" aria-label="Opération" />);
    expect(screen.getByRole('combobox', { name: 'Opération' })).toBeInTheDocument();
  });

  it('gives aria-labelledby precedence over aria-label', () => {
    render(
      <>
        <span id="titre">Pays visités</span>
        <Harness aria-labelledby="titre" aria-label="Ignoré" />
      </>,
    );
    const input = screen.getByRole('combobox', { name: 'Pays visités' });
    expect(input).not.toHaveAttribute('aria-label');
  });

  it('falls back to the generic name without id nor label', () => {
    render(<Harness />);
    expect(screen.getByRole('combobox', { name: 'Filtrer les options' })).toBeInTheDocument();
  });
});
