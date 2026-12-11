// Importation des modules
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import fr from '@/i18n/dictionaries/fr';
import TableFooter from './TableFooter';

// =================================================================
// TEST — TableFooter : compteurs accordés selon la langue
// =================================================================

const footer = (container) => container.querySelector('.data-table-footer');

afterEach(cleanup);

describe('<TableFooter>', () => {
  it('renders without a locale, in English', () => {
    const { container } = render(<TableFooter sqlHint="" rowCount={0} columnCount={1} />);
    // L'anglais met zéro au pluriel.
    expect(footer(container)).toHaveTextContent('0 rows');
    expect(footer(container)).toHaveTextContent('1 column');
  });

  it('writes English separators without a locale', () => {
    const { container } = render(<TableFooter sqlHint="" rowCount={1200} columnCount={2} />);
    expect(footer(container)).toHaveTextContent('1,200 rows');
    expect(footer(container)).toHaveTextContent('2 columns');
  });

  it('follows the locale it is given', () => {
    const { container } = render(
      <TableFooter sqlHint="" rowCount={1200} columnCount={1} locale="fr" labels={fr.table} />,
    );
    // textContent brut : toHaveTextContent ramènerait l'espace fine (U+202F) à une espace.
    expect(footer(container).textContent).toContain('1\u202f200 lignes');
    // Le français met un au singulier, comme l'anglais.
    expect(footer(container)).toHaveTextContent('1 colonne');
  });
});
