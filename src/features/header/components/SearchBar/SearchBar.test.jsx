// Importation des modules
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import SearchBar from './SearchBar';

// =================================================================
// TEST — SearchBar : langue de l'index chargé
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
});
