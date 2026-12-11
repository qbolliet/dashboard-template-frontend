// Importation des modules
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { SWRConfig } from 'swr';
import fr from '@/i18n/dictionaries/fr';
import en from '@/i18n/dictionaries/en';
import TableEmpty from '@registry/examples/table-empty.jsx';
import TypeAwareInputDate from '@registry/examples/type-aware-input-date.jsx';

// =================================================================
// TEST — un exemple du registry, rendu sans props puis dans une langue
// =================================================================
// Sans props, un exemple est ce que reçoit celui qui l'installe : ses composants parlent
// anglais et suivent les conventions anglaises. La documentation lui passe la langue de
// la page (`locale`, `dictionary`) : seul l'habillage change, pas le contenu.

const renderExample = (Example, props) => render(
  <SWRConfig value={{ provider: () => new Map() }}>
    <Example {...props} />
  </SWRConfig>,
);

afterEach(cleanup);

describe('registry example — table-empty', () => {
  it('shows the English empty message when rendered without props', () => {
    renderExample(TableEmpty);
    expect(screen.getByText('No row matches the filters.')).toBeInTheDocument();
  });

  it('shows the empty message of the language it receives', () => {
    renderExample(TableEmpty, { locale: 'fr', dictionary: fr });
    expect(screen.getByText(fr.table.emptyRows)).toBeInTheDocument();
    expect(screen.queryByText(en.table.emptyRows)).not.toBeInTheDocument();
  });

  it('keeps its own content whatever the language', () => {
    renderExample(TableEmpty, { locale: 'en', dictionary: en });
    expect(screen.getByText('Catalogue des indicateurs')).toBeInTheDocument();
  });
});

describe('registry example — type-aware-input-date', () => {
  it('follows the English date conventions when rendered without props', () => {
    renderExample(TypeAwareInputDate);
    expect(screen.getAllByRole('textbox')[0]).toHaveAttribute('placeholder', 'MM/DD/YYYY');
  });

  it('follows the date conventions of the language it receives', () => {
    renderExample(TypeAwareInputDate, { locale: 'fr', dictionary: fr });
    expect(screen.getAllByRole('textbox')[0]).toHaveAttribute('placeholder', 'JJ/MM/AAAA');
  });
});
