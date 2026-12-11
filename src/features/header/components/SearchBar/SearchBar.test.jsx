// Importation des modules
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import SearchBar from './SearchBar';

// =================================================================
// TEST — SearchBar : langue de l'index chargé, suggestions à son arrivée
// =================================================================

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

let fetchMock;

beforeEach(() => {
  fetchMock = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve([]) }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('<SearchBar>', () => {
  // Installée seule, sans configuration de site : l'index français est chargé.
  it('renders without a locale and loads the French index on focus', async () => {
    render(<SearchBar />);
    const input = screen.getByRole('combobox');
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.focus(input);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/search-index\.fr\.json$/);
  });

  it('loads the index of the locale it is given', async () => {
    render(<SearchBar locale="en" />);
    fireEvent.focus(screen.getByRole('combobox'));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/search-index\.en\.json$/);
  });

  // Les lettres tapées pendant le chargement de l'index ne sont pas perdues : leurs
  // suggestions apparaissent dès son arrivée, sans frappe supplémentaire.
  it('shows the suggestions of a query typed before the index arrived', async () => {
    let deliver;
    fetchMock.mockImplementation(() => new Promise((resolve) => { deliver = resolve; }));

    render(<SearchBar locale="en" />);
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'gdp' } });
    expect(screen.queryByRole('option')).toBeNull();

    await act(async () => {
      deliver({ ok: true, json: () => Promise.resolve([{ title: 'GDP', path: '/en/gdp', type: 'indicator', description: '', keywords: [], breadcrumb: [] }]) });
    });

    expect(await screen.findByRole('option')).toHaveTextContent('GDP');
  });
});
