import { describe, it, expect } from 'vitest';
import { DEFAULT_LOCALE } from './config';
import { FORMATS, formatsFor, intlLocaleFor } from './formats';
import { FORMATS as UNIT_FORMATS } from '@/utils/locale/formats';
import { d3LocaleFor } from './d3Locale';
import { d3LocaleFor as unitD3LocaleFor } from '@/utils/locale/d3Locale';

describe('application formats', () => {
  it('re-exports the single FORMATS table', () => {
    expect(FORMATS).toBe(UNIT_FORMATS);
  });

  it('falls back on the default locale of the manifest', () => {
    expect(formatsFor('xx')).toBe(FORMATS[DEFAULT_LOCALE]);
    expect(intlLocaleFor('xx')).toBe(FORMATS[DEFAULT_LOCALE].intlLocale);
    expect(d3LocaleFor('xx')).toBe(unitD3LocaleFor(DEFAULT_LOCALE));
  });

  it('reads a known locale as the unit does', () => {
    for (const locale of Object.keys(FORMATS)) {
      expect(formatsFor(locale)).toBe(FORMATS[locale]);
      expect(d3LocaleFor(locale)).toBe(unitD3LocaleFor(locale));
    }
  });
});
