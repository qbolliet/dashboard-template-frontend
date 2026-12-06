import { describe, it, expect } from 'vitest';
import { readLocaleFromPath, swapLocaleInPath, localeHomePath, localizePath } from './localePath';

const OPTIONS = { locales: ['fr', 'en'] };

describe('readLocaleFromPath', () => {
  it('reads the first segment as the locale', () => {
    expect(readLocaleFromPath('/en/comptabilite-nationale', OPTIONS)).toBe('en');
    expect(readLocaleFromPath('/fr', OPTIONS)).toBe('fr');
  });

  // trailingSlash vaut true à l'export statique et false en développement : les deux
  // formes du même chemin doivent se lire identiquement.
  it('tolerates a trailing slash', () => {
    expect(readLocaleFromPath('/en/', OPTIONS)).toBe('en');
    expect(readLocaleFromPath('/en/pib/', OPTIONS)).toBe('en');
  });

  it('returns null for the root — the entry point that negotiates the locale', () => {
    expect(readLocaleFromPath('/', OPTIONS)).toBeNull();
    expect(readLocaleFromPath('', OPTIONS)).toBeNull();
  });

  it('returns null when the first segment is not a shipped locale', () => {
    expect(readLocaleFromPath('/de/pib', OPTIONS)).toBeNull();
    expect(readLocaleFromPath('/pib/en', OPTIONS)).toBeNull();
    expect(readLocaleFromPath('/tutorials/graphql-api', OPTIONS)).toBeNull();
  });

  it('does not mistake a longer segment for a locale', () => {
    expect(readLocaleFromPath('/english/pib', OPTIONS)).toBeNull();
    expect(readLocaleFromPath('/fra', OPTIONS)).toBeNull();
  });

  it('returns null for non-string input', () => {
    expect(readLocaleFromPath(null, OPTIONS)).toBeNull();
  });
});

describe('swapLocaleInPath', () => {
  it('rewrites the locale segment and keeps the rest of the path', () => {
    expect(swapLocaleInPath('/fr/comptabilite-nationale/france/pib', 'en', OPTIONS))
      .toBe('/en/comptabilite-nationale/france/pib');
  });

  it('rewrites the home page of a locale', () => {
    expect(swapLocaleInPath('/fr', 'en', OPTIONS)).toBe('/en');
  });

  it('preserves the trailing slash convention of the input', () => {
    expect(swapLocaleInPath('/fr/pib/', 'en', OPTIONS)).toBe('/en/pib/');
    expect(swapLocaleInPath('/fr/pib', 'en', OPTIONS)).toBe('/en/pib');
    expect(swapLocaleInPath('/fr/', 'en', OPTIONS)).toBe('/en/');
  });

  it('returns the path untouched when it carries no locale segment', () => {
    expect(swapLocaleInPath('/tutorials/graphql-api', 'en', OPTIONS)).toBe('/tutorials/graphql-api');
    expect(swapLocaleInPath('/', 'en', OPTIONS)).toBe('/');
  });

  it('is idempotent when the target locale is the current one', () => {
    expect(swapLocaleInPath('/fr/pib', 'fr', OPTIONS)).toBe('/fr/pib');
  });

  it('round-trips with readLocaleFromPath', () => {
    const swapped = swapLocaleInPath('/fr/pib', 'en', OPTIONS);

    expect(readLocaleFromPath(swapped, OPTIONS)).toBe('en');
  });
});

describe('localeHomePath', () => {
  it('builds the home path of a locale', () => {
    expect(localeHomePath('en')).toBe('/en');
    expect(localeHomePath('fr')).toBe('/fr');
  });
});

describe('localizePath', () => {
  it('mounts a manifest path under the locale', () => {
    expect(localizePath('/comptabilite-nationale/france', 'en')).toBe('/en/comptabilite-nationale/france');
    expect(localizePath('/a-propos#sources', 'fr')).toBe('/fr/a-propos#sources');
  });

  it('maps the manifest root to the locale home', () => {
    expect(localizePath('/', 'fr')).toBe('/fr');
  });

  it('leaves external, protocol-relative, anchor and relative links untouched', () => {
    expect(localizePath('https://example.org/x', 'fr')).toBe('https://example.org/x');
    expect(localizePath('//cdn.example.org/x.png', 'fr')).toBe('//cdn.example.org/x.png');
    expect(localizePath('#sources', 'fr')).toBe('#sources');
    expect(localizePath('mailto:contact@example.org', 'fr')).toBe('mailto:contact@example.org');
    expect(localizePath('voisine', 'fr')).toBe('voisine');
  });
});
