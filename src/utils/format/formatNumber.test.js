import { describe, it, expect, vi, afterEach } from 'vitest';
import { formatNumber } from './formatNumber';

describe('formatNumber', () => {
  it('formats a plain number with the default en-US locale', () => {
    expect(formatNumber(1234.5, {})).toBe('1,234.5');
  });

  it('tolerantly parses French-formatted textual input (space thousands, comma decimal)', () => {
    expect(formatNumber('1 234,5', {})).toBe('1,234.5');
  });

  it('returns the raw value stringified when parsing fails', () => {
    expect(formatNumber('not-a-number', {})).toBe('not-a-number');
    expect(formatNumber(undefined, {})).toBe('undefined');
  });

  it('applies `decimals` to both the min and max fraction digits', () => {
    expect(formatNumber(5, { decimals: 2 })).toBe('5.00');
  });

  describe('minDecimals/maxDecimals guard against RangeError (min > max)', () => {
    it('drops the inherited minimum when only maxDecimals is explicit', () => {
      // decimals:3 → min=max=3, then maxDecimals:1 overrides max only → min(3) > max(1).
      // maxDecimals is the explicit bound, so it wins: min drops to 1.
      expect(formatNumber(5, { decimals: 3, maxDecimals: 1 })).toBe('5.0');
    });

    it('raises the inherited maximum when only minDecimals is explicit', () => {
      // decimals:1 → min=max=1, then minDecimals:3 overrides min only → min(3) > max(1).
      // minDecimals is the explicit bound, so it wins: max rises to 3.
      expect(formatNumber(5, { decimals: 1, minDecimals: 3 })).toBe('5.000');
    });

    it('favors the upper bound when both minDecimals and maxDecimals are explicit', () => {
      expect(formatNumber(5, { minDecimals: 3, maxDecimals: 1 })).toBe('5.0');
    });
  });

  it('uses compact notation', () => {
    expect(formatNumber(1200000, { compact: true }))
      .toBe('1.2M');
  });

  describe('style: "currency"', () => {
    afterEach(() => {
      vi.restoreAllMocks();
      vi.resetModules();
    });

    it('formats with the given currency, ignoring prefix/suffix', () => {
      expect(formatNumber(5, { style: 'currency', currency: 'EUR', prefix: '~', suffix: '!!' }))
        .toBe('€5.00');
    });

    it('keeps the same currency in French and in English: only position and separators change', () => {
      expect(formatNumber(1000, { style: 'currency', currency: 'EUR', decimals: 0, locale: 'fr-FR' }))
        .toBe('1\u202f000\u00a0€');
      expect(formatNumber(1000, { style: 'currency', currency: 'EUR', decimals: 0, locale: 'en-US' }))
        .toBe('€1,000');
    });

    it('formats a plain number and warns once when the currency is missing', async () => {
      // Module rechargé : l'avertissement « une seule fois » est un état de module, que les
      // autres tests du fichier ont pu consommer.
      vi.resetModules();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { formatNumber: fresh } = await import('./formatNumber');

      expect(fresh(5, { style: 'currency' })).toBe('5');
      expect(fresh(1234.5, { style: 'currency', locale: 'fr-FR' })).toBe('1\u202f234,5');
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain('currency');
    });
  });

  // Le suffixe est DÉDUIT d'Intl, pas écrit en dur : le français veut une espace fine
  // insécable (U+202F) avant le signe, l'anglais rien du tout. C'est ce qui évite de
  // maintenir une table de conventions typographiques à la main.
  it('formats style: "percent" as the raw number (no x100) with the locale percent suffix', () => {
    expect(formatNumber(50, { style: 'percent' })).toBe('50%');
  });

  it('uses the French percent convention when asked for it', () => {
    const french = new Intl.NumberFormat('fr-FR', { style: 'percent' }).formatToParts(1);
    const frenchSuffix = french.slice(french.findIndex((p) => p.type === 'percentSign') - 1)
      .map((p) => p.value).join('');

    expect(formatNumber(50, { style: 'percent', locale: 'fr-FR' }))
      .toBe(`${new Intl.NumberFormat('fr-FR', {}).format(50)}${frenchSuffix}`);
  });

  it('lets an explicit suffix override the implicit percent sign on style: "percent"', () => {
    expect(formatNumber(50, { style: 'percent', suffix: ' pts' }))
      .toBe('50 pts');
  });

  it('applies prefix and suffix around the formatted number', () => {
    expect(formatNumber(5, { prefix: '~', suffix: 'kg' })).toBe('~5kg');
  });

  it('appends `unit` only when no suffix is already set', () => {
    expect(formatNumber(5, { unit: 'kg' })).toBe('5 kg');
    expect(formatNumber(5, { suffix: '!', unit: 'kg' })).toBe('5!');
  });

  it('respects a custom locale', () => {
    expect(formatNumber(1234.5, { locale: 'fr-FR' })).toBe('1\u202f234,5');
  });
});
