// Importation des modules
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import TableFooter from './TableFooter';

// =================================================================
// TEST — TableFooter : compteurs accordés selon la langue
// =================================================================

const footer = (container) => container.querySelector('.data-table-footer');

afterEach(cleanup);

describe('<TableFooter>', () => {
  it('renders without a locale, in French', () => {
    const { container } = render(<TableFooter sqlHint="" rowCount={0} columnCount={1} />);
    // Le français met zéro au singulier.
    expect(footer(container)).toHaveTextContent('0 ligne');
    expect(footer(container)).toHaveTextContent('1 colonne');
  });

  it('writes French separators without a locale', () => {
    const { container } = render(<TableFooter sqlHint="" rowCount={1200} columnCount={2} />);
    // textContent brut : toHaveTextContent ramènerait l'espace fine (U+202F) à une espace.
    expect(footer(container).textContent).toContain('1\u202f200 lignes');
    expect(footer(container)).toHaveTextContent('2 colonnes');
  });

  it('follows the locale it is given', () => {
    const labels = {
      rowCount: { one: '{count} row', other: '{count} rows' },
      columnCount: { one: '{count} column', other: '{count} columns' },
    };
    const { container } = render(
      <TableFooter sqlHint="" rowCount={1200} columnCount={1} locale="en" labels={labels} />,
    );
    expect(footer(container)).toHaveTextContent('1,200 rows');
    expect(footer(container)).toHaveTextContent('1 column');
  });
});
