import { describe, it, expect } from 'vitest';
import { FALLBACK_LOCALE, FORMATS, formatsFor, intlLocaleFor } from './formats';

describe('formatsFor', () => {
  it('reads the conventions of a known locale', () => {
    expect(formatsFor('fr')).toBe(FORMATS.fr);
    expect(formatsFor('en')).toBe(FORMATS.en);
  });

  it('falls back on FALLBACK_LOCALE for a missing or unknown locale', () => {
    expect(FALLBACK_LOCALE).toBe('fr');
    expect(formatsFor(undefined)).toBe(FORMATS.fr);
    expect(formatsFor('xx')).toBe(FORMATS.fr);
  });

  // L'application passe la langue par défaut du manifeste en second argument.
  it('falls back on the fallback locale given by the caller', () => {
    expect(formatsFor('xx', 'en')).toBe(FORMATS.en);
    expect(formatsFor(undefined, 'en')).toBe(FORMATS.en);
  });

  it('never returns undefined, even with an unknown fallback', () => {
    expect(formatsFor('xx', 'yy')).toBe(FORMATS[FALLBACK_LOCALE]);
  });
});

describe('intlLocaleFor', () => {
  it('maps a site locale to its Intl tag', () => {
    expect(intlLocaleFor('fr')).toBe('fr-FR');
    expect(intlLocaleFor('en')).toBe('en-US');
    expect(intlLocaleFor('xx')).toBe('fr-FR');
    expect(intlLocaleFor('xx', 'en')).toBe('en-US');
  });

  // Les séparateurs viennent d'Intl : le tag doit en choisir les bons.
  it('drives the separators of Intl.NumberFormat', () => {
    expect(new Intl.NumberFormat(intlLocaleFor('fr')).format(1234.5)).toBe('1 234,5');
    expect(new Intl.NumberFormat(intlLocaleFor('en')).format(1234.5)).toBe('1,234.5');
  });
});
