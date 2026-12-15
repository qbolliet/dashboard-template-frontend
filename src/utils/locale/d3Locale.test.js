import { describe, it, expect } from 'vitest';
import { d3LocaleFor } from './d3Locale';

const JANUARY = new Date(Date.UTC(2026, 0, 15));

describe('d3LocaleFor', () => {
  it('formats numbers with the French separators', () => {
    // fr-FR de d3 : espace insécable (U+00A0) pour les milliers, virgule décimale.
    expect(d3LocaleFor('fr').format(',.1f')(1234.5)).toBe('1 234,5');
  });

  it('formats numbers with the English separators', () => {
    expect(d3LocaleFor('en').format(',.1f')(1234.5)).toBe('1,234.5');
  });

  it('prints no currency symbol for the `$` of a specifier, whatever the locale', () => {
    // La devise appartient à la donnée : ni « € » sous /fr, ni « $ » sous /en.
    expect(d3LocaleFor('fr').format('$,.0f')(1000)).toBe('1\u00a0000');
    expect(d3LocaleFor('en').format('$,.0f')(1000)).toBe('1,000');
  });

  it('names the months in the locale', () => {
    expect(d3LocaleFor('fr').utcFormat('%B')(JANUARY)).toBe('janvier');
    expect(d3LocaleFor('en').utcFormat('%B')(JANUARY)).toBe('January');
  });

  it('carries the billion prefix of the locale', () => {
    expect(d3LocaleFor('fr').siPrefixBillion).toBe('G');
    expect(d3LocaleFor('en').siPrefixBillion).toBe('B');
  });

  it('falls back on English for a missing or unknown locale', () => {
    expect(d3LocaleFor(undefined)).toBe(d3LocaleFor('en'));
    expect(d3LocaleFor('xx')).toBe(d3LocaleFor('en'));
  });

  it('falls back on the fallback locale given by the caller', () => {
    expect(d3LocaleFor('xx', 'fr')).toBe(d3LocaleFor('fr'));
  });

  it('caches the formatters per locale', () => {
    expect(d3LocaleFor('en')).toBe(d3LocaleFor('en'));
    expect(d3LocaleFor('en')).not.toBe(d3LocaleFor('fr'));
  });
});
