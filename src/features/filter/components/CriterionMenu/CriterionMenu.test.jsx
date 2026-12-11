// Importation des modules
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import CriterionMenu from './CriterionMenu';

// =================================================================
// TEST — CriterionMenu : nom des selects et chargement des variables
// =================================================================

const VARIABLES = [
  { value: 'gdp', label: 'PIB', typeFamily: 'NUMBER', isCategorical: false, filterOperations: ['GT', 'LT'] },
  { value: 'country', label: 'Pays', typeFamily: 'STRING', isCategorical: true, filterOperations: ['IN', 'EQ'] },
];

const EMPTY = { variable: null, operation: null, value: null };

const renderMenu = (props) => render(
  <CriterionMenu criterion={EMPTY} onChange={() => {}} variables={VARIABLES} {...props} />,
);

afterEach(cleanup);

describe('CriterionMenu — nom accessible des selects', () => {
  it('names each select by its visible row label (showLabels)', () => {
    renderMenu({ showLabels: true });
    expect(screen.getByLabelText(/^Variable/)).toHaveAttribute('role', 'combobox');
    // Le numéro d'étape du <label> est masqué : il ne s'accole pas au nom
    expect(screen.getByRole('combobox', { name: 'Variable' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Opération' })).toBeInTheDocument();
  });

  it('names each select by aria-label when the row labels are hidden', () => {
    renderMenu({ showLabels: false });
    expect(screen.getByRole('combobox', { name: 'Variable' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Opération' })).toBeInTheDocument();
  });

  // Menu de valeurs catégoriel (simple et multiple) : nommé par le libellé de sa ligne,
  // avec ou sans libellés visibles, et non par le libellé générique « Filtrer country »
  it.each([
    ['IN', true], ['IN', false], ['EQ', true], ['EQ', false],
  ])('names the categorical value menu by its row label (%s, showLabels %s)', (operation, showLabels) => {
    const criterion = { variable: 'country', operation, value: null, typeFamily: 'STRING', isCategorical: true };
    renderMenu({ criterion, showLabels });
    expect(screen.getByRole('combobox', { name: 'Valeur' })).toBeInTheDocument();
  });

  it('names the value menu with the wording passed in labels', () => {
    const criterion = { variable: 'country', operation: 'IN', value: null, typeFamily: 'STRING', isCategorical: true };
    renderMenu({ criterion, labels: { value: 'Value' } });
    expect(screen.getByRole('combobox', { name: 'Value' })).toBeInTheDocument();
  });
});

describe('CriterionMenu — chargement des variables', () => {
  const openVariables = () => fireEvent.click(screen.getAllByRole('button', { name: /ouvrir la liste/i })[0]);

  it('shows the loading state of the variable list', () => {
    renderMenu({ variables: [], variablesLoading: true });
    openVariables();
    const listbox = screen.getByRole('listbox');
    expect(listbox).toHaveAttribute('aria-busy', 'true');
    expect(within(listbox).getByText('Chargement…')).toBeInTheDocument();
  });

  it('shows the error of the variable list', () => {
    renderMenu({ variables: [], variablesError: new Error('panne') });
    openVariables();
    expect(within(screen.getByRole('listbox')).getByText('Impossible de charger les options.')).toBeInTheDocument();
  });
});

describe('CriterionMenu — type du critère émis', () => {
  // Saisie d'une valeur numérique dans le champ de la carte
  const typeValue = (value) => fireEvent.change(screen.getByRole('spinbutton', { name: 'Valeur' }), { target: { value } });

  it.each([
    ['without a type', {}],
    ['with a stale type', { typeFamily: 'STRING', isCategorical: true }],
  ])('emits the type of the column for a criterion passed %s', (_, type) => {
    const onChange = vi.fn();
    const criterion = { variable: 'gdp', operation: 'GT', value: '', ...type };
    renderMenu({ criterion, onChange, lockedVariable: true });
    typeValue('100');
    expect(onChange.mock.calls.at(-1)[0]).toEqual(expect.objectContaining({
      variable: 'gdp', operation: 'GT', value: '100', typeFamily: 'NUMBER', isCategorical: false,
    }));
  });

  it("keeps the parent's type while the metadata are not loaded", () => {
    const onChange = vi.fn();
    const criterion = { variable: 'gdp', operation: 'GT', value: '', typeFamily: 'NUMBER', isCategorical: false };
    renderMenu({ criterion, onChange, variables: [], lockedVariable: true });
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '100' } });
    expect(onChange.mock.calls.at(-1)[0]).toEqual(expect.objectContaining({ typeFamily: 'NUMBER', value: '100' }));
  });
});
