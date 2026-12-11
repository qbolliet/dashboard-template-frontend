// Importation des modules
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import en from '@/i18n/dictionaries/en';
import Table from './Table';

// =================================================================
// TEST — Table : compteurs traduits, accordés et formatés
// =================================================================

const columns = [{ key: 'group', label: 'Group' }];
const rows = (n) => Array.from({ length: n }, (_, i) => ({ id: i, group: i < 3 ? 'a' : 'b' }));

const renderTable = (props) => render(<Table columns={columns} locale="en" labels={en.table} {...props} />);
const meta = (container) => container.querySelector('.data-table-meta');

afterEach(cleanup);

describe('<Table> — row counter', () => {
  it('agrees the counter in the singular', () => {
    const { container } = renderTable({ data: rows(1) });
    expect(meta(container)).toHaveTextContent(/^1 row$/);
  });

  it('shows the filtered count over the total', () => {
    const { container } = renderTable({
      data: rows(20),
      defaultFilter: [{ type: 'criterion', variable: 'group', operation: 'EQ', value: 'a' }],
    });
    expect(meta(container)).toHaveTextContent(/^3 \/ 20 rows$/);
  });

  it('writes the numbers with the separators of the locale', () => {
    const { container } = renderTable({ data: rows(1200) });
    expect(meta(container)).toHaveTextContent(/^1,200 rows$/);
    expect(container.querySelector('.data-table-footer')).toHaveTextContent('1,200 rows');
  });

  it('translates the value counter of the column filter', () => {
    renderTable({ data: rows(20) });
    fireEvent.click(screen.getByRole('button', { name: 'Filter Group' }));
    expect(screen.getByText('2 values')).toBeInTheDocument();
  });
});

// Installé seul, sans configuration de site : la table reste en français.
describe('<Table> — without a locale', () => {
  it('falls back on French separators and plural rules', () => {
    const { container } = render(<Table columns={columns} data={rows(1200)} />);
    // textContent brut : toHaveTextContent ramènerait l'espace fine (U+202F) à une espace.
    expect(meta(container).textContent).toBe('1\u202f200 lignes');
    expect(container.querySelector('.data-table-footer').textContent).toContain('1\u202f200 lignes');
  });
});
