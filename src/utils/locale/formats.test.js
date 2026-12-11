import { describe, it, expect } from 'vitest';
import { FALLBACK_LOCALE, FORMATS, formatsFor, intlLocaleFor } from './formats';
import { DEFAULT_INTL_LOCALE } from '@/utils/format/constants';
import { DEFAULT_DATE_ORDER } from '@/components/filter/utils/dateParse';

describe('formatsFor', () => {
  it('reads the conventions of a known locale', () => {
    expect(formatsFor('fr')).toBe(FORMATS.fr);
    expect(formatsFor('en')).toBe(FORMATS.en);
  });

  it('falls back on FALLBACK_LOCALE for a missing or unknown locale', () => {
    expect(FALLBACK_LOCALE).toBe('en');
    expect(formatsFor(undefined)).toBe(FORMATS.en);
    expect(formatsFor('xx')).toBe(FORMATS.en);
  });

  // L'application passe la langue par défaut du manifeste en second argument.
  it('falls back on the fallback locale given by the caller', () => {
    expect(formatsFor('xx', 'fr')).toBe(FORMATS.fr);
    expect(formatsFor(undefined, 'fr')).toBe(FORMATS.fr);
  });

  it('never returns undefined, even with an unknown fallback', () => {
    expect(formatsFor('xx', 'yy')).toBe(FORMATS[FALLBACK_LOCALE]);
  });
});

describe('intlLocaleFor', () => {
  it('maps a site locale to its Intl tag', () => {
    expect(intlLocaleFor('fr')).toBe('fr-FR');
    expect(intlLocaleFor('en')).toBe('en-US');
    expect(intlLocaleFor('xx')).toBe('en-US');
    expect(intlLocaleFor('xx', 'fr')).toBe('fr-FR');
  });

  // Les séparateurs viennent d'Intl : le tag doit en choisir les bons.
  it('drives the separators of Intl.NumberFormat', () => {
    expect(new Intl.NumberFormat(intlLocaleFor('fr')).format(1234.5)).toBe('1 234,5');
    expect(new Intl.NumberFormat(intlLocaleFor('en')).format(1234.5)).toBe('1,234.5');
  });
});

// Les primitives de filtre et de format ne dépendent pas de cette unité (elle installerait
// d3) : leurs défauts sont des littéraux. Ils doivent rester ceux de FALLBACK_LOCALE, sans
// quoi un composant sans `locale` mélangerait deux conventions.
describe('literal defaults of the components', () => {
  it('match the conventions of FALLBACK_LOCALE', () => {
    const fallback = formatsFor(FALLBACK_LOCALE);
    expect(DEFAULT_INTL_LOCALE).toBe(fallback.intlLocale);
    expect(DEFAULT_DATE_ORDER).toBe(fallback.dateOrder);
  });
});
