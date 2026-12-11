import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';

// jsdom ne mesure rien : <ParentSize> resterait à largeur nulle et ne rendrait pas le graphique.
vi.mock('@visx/responsive', async (importOriginal) => ({
  ...(await importOriginal()),
  ParentSize: ({ children }) => children({ width: 800, height: 420 }),
}));

// Pas de canvas 2D sous jsdom : mesure approchée, comme le rendu serveur.
vi.mock('../../utils/measureText', async (importOriginal) => ({
  ...(await importOriginal()),
  measureText: (text, fontSize = 11) => String(text).length * fontSize * 0.6,
}));

import MultiChart from './MultiChart';

// =================================================================
// TEST — <MultiChart> : LES AXES SUIVENT LA PROP `locale`
// =================================================================
// Une spécification d3 (`,.1f`) ne dit rien des séparateurs : c'est la locale passée au
// formateur qui les choisit. Les graduations de l'axe y trahissent donc la langue
// réellement transmise aux axes.

afterEach(cleanup);

const data = [{
  label: 'A',
  data: [
    { year: 2020, value: 12000 },
    { year: 2021, value: 18000 },
  ],
}];

const yTicks = (locale) => [...render(
  <MultiChart data={data} x="year" y="value" format={{ y: ',.1f' }} locale={locale} />,
).container.querySelectorAll('text')].map((t) => t.textContent);

describe('<MultiChart> : formatage des axes', () => {
  it('locale en : virgule des milliers, point décimal', () => {
    expect(yTicks('en')).toContain('12,000.0');
  });

  it('locale fr : espace insécable des milliers, virgule décimale', () => {
    expect(yTicks('fr')).toContain('12 000,0');
  });
});
