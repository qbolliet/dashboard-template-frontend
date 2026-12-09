// Importation des modules
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { SWRConfig } from 'swr';
import { request } from '@/lib/api/client';
import { GET_FIELD_STATS } from '@/lib/api/documents';
import ConstraintField from './ConstraintField';

// =================================================================
// TEST — ConstraintField : piste (trackScope) séparée de la validation
// =================================================================
// Transport mock réel (fixtures du panel macro) : gdp va de 98 à 112.2 sur toute la
// colonne, de 100 à 103.4 pour la France. `request` est espionné pour compter les
// appels à getFieldStats.

vi.mock('@/lib/api/client', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, request: vi.fn(actual.request) };
});

const FRANCE = { children: [{ criterion: { variable: 'country', operation: 'IN', value: ['France'] } }] };
const NOWHERE = { children: [{ criterion: { variable: 'country', operation: 'IN', value: ['Atlantide'] } }] };

// Cache SWR isolé par test : sans lui, les réponses d'un test fuiraient dans le suivant.
const renderField = (props) => render(
  <SWRConfig value={{ provider: () => new Map() }}>
    <ConstraintField fieldName="gdp" typeFamily="NUMBER" displayFormat={null} {...props} />
  </SWRConfig>,
);

// Bornes de la piste lues sur la poignée (slider ARIA)
const track = () => {
  const thumb = screen.getByRole('slider');
  return [thumb.getAttribute('aria-valuemin'), thumb.getAttribute('aria-valuemax')];
};

const statsCalls = () => request.mock.calls.filter(([doc]) => doc === GET_FIELD_STATS);

// Accolades : une fonction RENVOYÉE par beforeEach serait appelée comme nettoyage
beforeEach(() => { request.mockClear(); });
afterEach(cleanup);

describe('ConstraintField — trackScope', () => {
  it('spans the track over the values trackScope still reaches', async () => {
    renderField({ trackScope: FRANCE });
    await waitFor(() => expect(track()).toEqual(['100', '103.4']));
  });

  it('keeps the validation on the global bounds', async () => {
    // 111 est hors de la France mais dans la colonne : valide, et la piste s'élargit jusqu'à lui
    const { container } = renderField({ trackScope: FRANCE, validate: true, defaultValueLow: '111' });
    await waitFor(() => expect(track()).toEqual(['100', '111']));
    // Message du champ lui-même (l'annonceur ARIA global vit hors du conteneur)
    expect(within(container).queryByText(/Hors de/)).toBeNull();
  });

  it('widens the track to the current value, within the global bounds', async () => {
    // 120 dépasse la colonne : invalide, et la piste s'arrête au maximum global
    const { container } = renderField({ trackScope: FRANCE, validate: true, defaultValueLow: '120' });
    await waitFor(() => expect(track()).toEqual(['100', '112.2']));
    expect(within(container).getByText('Hors de 98 – 112,2')).toBeInTheDocument();
  });

  it('keeps the previous track while a new scope loads', async () => {
    const view = renderField({ trackScope: FRANCE });
    await waitFor(() => expect(track()).toEqual(['100', '103.4']));

    // Réponse du nouveau périmètre suspendue : la piste ne doit pas revenir aux bornes globales
    request.mockImplementationOnce(() => new Promise(() => {}));
    const GERMANY = { children: [{ criterion: { variable: 'country', operation: 'IN', value: ['Allemagne'] } }] };
    view.rerender(
      <SWRConfig value={{ provider: () => new Map() }}>
        <ConstraintField fieldName="gdp" typeFamily="NUMBER" displayFormat={null} trackScope={GERMANY} />
      </SWRConfig>,
    );
    await waitFor(() => expect(statsCalls().at(-1)[1].structuredFilters).toEqual(GERMANY));
    expect(track()).toEqual(['100', '103.4']);
  });

  it('falls back to the global bounds when the scope holds no row', async () => {
    renderField({ trackScope: NOWHERE });
    await waitFor(() => expect(statsCalls()).toHaveLength(2));
    await waitFor(() => expect(track()).toEqual(['98', '112.2']));
  });

  it('sends no extra request without trackScope (or with a null one)', async () => {
    renderField({});
    await waitFor(() => expect(track()).toEqual(['98', '112.2']));
    expect(statsCalls()).toHaveLength(1);

    cleanup();
    request.mockClear();
    renderField({ trackScope: null });
    await waitFor(() => expect(track()).toEqual(['98', '112.2']));
    expect(statsCalls()).toHaveLength(1);
  });
});

// =================================================================
// TEST — ConstraintField : premier mouvement sur une plage vide
// =================================================================
// Bornes statiques (sans `fieldName`, donc sans requête) : la piste va de `min` à `max`.
// Une borne vide vaut l'extrémité de la piste où sa poignée est dessinée ; le premier
// mouvement de l'autre poignée émet donc une plage complète et valide.

const renderStatic = (props) => {
  const onChange = vi.fn();
  const onValidityChange = vi.fn();
  const view = render(
    <ConstraintField onChange={onChange} onValidityChange={onValidityChange} {...props} />,
  );
  return { ...view, onChange, onValidityChange };
};

// Poignées dans l'ordre du DOM : basse puis haute
const thumbs = () => screen.getAllByRole('slider');

describe('ConstraintField — empty range', () => {
  const RANGE = { rangeMode: true, min: 0, max: 100, step: 1 };

  it('keeps the empty high bound at the track end when the low thumb moves', () => {
    const { onChange, onValidityChange } = renderStatic(RANGE);
    fireEvent.keyDown(thumbs()[0], { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith({ min: '1', max: '100' });
    expect(onValidityChange).toHaveBeenLastCalledWith(true);
  });

  it('keeps the empty low bound at the track start when the high thumb moves', () => {
    const { onChange, onValidityChange } = renderStatic(RANGE);
    fireEvent.keyDown(thumbs()[1], { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith({ min: '0', max: '99' });
    expect(onValidityChange).toHaveBeenLastCalledWith(true);
  });

  it('keeps a typed bound and fills the other one when its own thumb moves', () => {
    const { onChange } = renderStatic(RANGE);
    // Borne basse saisie au clavier, borne haute vide
    fireEvent.change(screen.getByLabelText('Min'), { target: { value: '20' } });
    expect(onChange).toHaveBeenLastCalledWith({ min: '20', max: '' });

    // La poignée basse part de la valeur saisie ; la haute reste au bout de la piste
    fireEvent.keyDown(thumbs()[0], { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith({ min: '21', max: '100' });
  });

  it('keeps a typed bound when the thumb of the empty one moves', () => {
    const { onChange } = renderStatic(RANGE);
    fireEvent.change(screen.getByLabelText('Max'), { target: { value: '50' } });

    fireEvent.keyDown(thumbs()[0], { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith({ min: '1', max: '50' });
  });

  it('draws and announces an empty bound at its track end', () => {
    renderStatic(RANGE);
    const [lowThumb, highThumb] = thumbs();
    expect(lowThumb).toHaveAttribute('aria-valuenow', '0');
    expect(lowThumb).toHaveAttribute('aria-valuemax', '100');
    expect(highThumb).toHaveAttribute('aria-valuenow', '100');
    expect(highThumb).toHaveAttribute('aria-valuemin', '0');
  });

  it('emits a complete date range on the first move of either thumb', () => {
    const DATES = { valueType: 'date', rangeMode: true, min: '01/01/2020', max: '31/12/2020' };
    const { onChange, onValidityChange } = renderStatic(DATES);
    fireEvent.keyDown(thumbs()[0], { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith({ value: '02/01/2020 → 31/12/2020' });
    expect(onValidityChange).toHaveBeenLastCalledWith(true);

    cleanup();
    const second = renderStatic(DATES);
    fireEvent.keyDown(thumbs()[1], { key: 'ArrowLeft' });
    expect(second.onChange).toHaveBeenLastCalledWith({ value: '01/01/2020 → 30/12/2020' });
    expect(second.onValidityChange).toHaveBeenLastCalledWith(true);
  });
});

// =================================================================
// TEST — ConstraintField : message « hors bornes » traduisible
// =================================================================

describe('ConstraintField — out-of-bounds message', () => {
  it('formats the bounds with intlLocale inside the outOfBounds label', () => {
    const { container } = renderStatic({
      min: 0, max: 10000, validate: true, defaultValueLow: '20000',
      intlLocale: 'en-US', labels: { outOfBounds: 'Out of {range}' },
    });
    expect(within(container).getByText('Out of 0 – 10,000')).toBeInTheDocument();
  });

  it('writes date bounds in the dateOrder of the input', () => {
    const { container } = renderStatic({
      valueType: 'date', min: '01/01/2020', max: '31/12/2020', validate: true,
      defaultValueLow: '15/06/2021',
    });
    expect(within(container).getByText('Hors de 01/01/2020 – 31/12/2020')).toBeInTheDocument();
  });
});
