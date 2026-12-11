// Importation des modules
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { SWRConfig } from 'swr';
import MultiCriterionMenu from '@/features/filter/components/MultiCriterionMenu/MultiCriterionMenu';
import en from '@/i18n/dictionaries/en';
import fr from '@/i18n/dictionaries/fr';
import { filterLabels } from './filterLabels';

// =================================================================
// TEST — menu de filtres avec les libellés anglais du site
// =================================================================
// La fusion testée est celle qu'IndicatorExplorer passe au menu ; les bornes et les
// options viennent du transport mock.

const VARIABLES = [
  { value: 'gdp', label: 'GDP', typeFamily: 'NUMBER', isCategorical: false, filterOperations: ['GT', 'LT'], displayFormat: null },
  { value: 'country', label: 'Country', typeFamily: 'STRING', isCategorical: true, filterOperations: ['IN'] },
];

const renderMenu = (props) => render(
  <SWRConfig value={{ provider: () => new Map() }}>
    <MultiCriterionMenu variables={VARIABLES} labels={filterLabels(en)} intlLocale="en-US" {...props} />
  </SWRConfig>,
);

const GDP = { variable: 'gdp', operation: 'GT', typeFamily: 'NUMBER' };

afterEach(cleanup);

describe('filterLabels', () => {
  it('is empty without a dictionary, so the controls keep their defaults', () => {
    expect(filterLabels()).toEqual({});
    expect(filterLabels({})).toEqual({});
  });

  it('merges the namespaces of the filter controls', () => {
    expect(filterLabels(fr).valid).toBe(fr.filter.valid);
    expect(filterLabels(fr).openCalendar).toBe(fr.typeAwareInput.openCalendar);
  });
});

describe('filter menu — English site labels', () => {
  it('asks to choose a variable first', () => {
    renderMenu();
    expect(screen.getByText('Choose a variable first')).toBeInTheDocument();
  });

  it.each([
    ['100', 'Valid'],
    ['', 'Invalid'],
  ])('writes the validity of a card in its footer (value « %s »)', (value, wording) => {
    const { container } = renderMenu({ defaultCriteria: [{ ...GDP, value }], validate: true, footer: true });
    expect(container.querySelector('.criterion-card__pill')).toHaveTextContent(new RegExp(`^${wording}$`));
  });

  it('says the maximum number of criteria is reached', () => {
    renderMenu({ maxCriteria: 1 });
    expect(screen.getByText('Maximum number of criteria reached (1).')).toBeInTheDocument();
  });

  it('passes the constraintField wording down to a numeric value', async () => {
    const { container } = renderMenu({ defaultCriteria: [{ ...GDP, value: '999999' }], validate: true });
    // Les bornes arrivent du transport mock
    expect(await within(container).findByText(/^Out of /)).toBeInTheDocument();
  });

  it('shows the loading state of the variable menu in English', () => {
    renderMenu({ variables: [], variablesLoading: true });
    // Premier des menus de la carte : celui des variables
    fireEvent.click(screen.getAllByRole('button', { name: 'Open the list' })[0]);
    expect(within(screen.getByRole('listbox')).getByText('Loading…')).toBeInTheDocument();
  });

  it('shows the empty state of the value menu in English', async () => {
    renderMenu({
      defaultCriteria: [{ variable: 'country', operation: 'IN', value: [], typeFamily: 'STRING', isCategorical: true }],
    });
    const input = screen.getByRole('combobox', { name: 'Value' });
    fireEvent.click(input);
    fireEvent.change(input, { target: { value: 'zzzz' } });
    expect(await screen.findByText('No results')).toBeInTheDocument();
  });

  it('names the toggle of the connector menu in English', () => {
    renderMenu({ defaultCriteria: [GDP, GDP] });
    const connector = screen.getByRole('combobox', { name: 'Logical connector' });
    expect(within(connector.closest('.mcm-connector__select')).getByRole('button', { name: 'Open the list' }))
      .toBeInTheDocument();
  });

  it('translates the calendar of a date value', () => {
    renderMenu({
      variables: [{ value: 'date_obs', label: 'Date', typeFamily: 'DATE', isCategorical: false, filterOperations: ['AFTER'] }],
      defaultCriteria: [{ variable: 'date_obs', operation: 'AFTER', value: '', typeFamily: 'DATE' }],
    });
    fireEvent.click(screen.getByRole('button', { name: 'Open the calendar' }));
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeInTheDocument();
  });
});
