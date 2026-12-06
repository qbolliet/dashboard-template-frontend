import { describe, it, expect } from 'vitest';
import { isDocsLink, splitDocsLink } from './docsLinks';

describe('isDocsLink', () => {
  it('accepte les chemins de page à la racine', () => {
    expect(isDocsLink('/')).toBe(true);
    expect(isDocsLink('/components/stat-card')).toBe(true);
    expect(isDocsLink('/design-system/customization#niveau-a.b')).toBe(true);
  });

  it('refuse les fichiers, URL externes, ancres et chemins relatifs', () => {
    expect(isDocsLink('/logo.svg')).toBe(false);
    expect(isDocsLink('/r/stat-card.json')).toBe(false);
    expect(isDocsLink('//cdn.exemple.org/x')).toBe(false);
    expect(isDocsLink('https://exemple.org')).toBe(false);
    expect(isDocsLink('#api')).toBe(false);
    expect(isDocsLink('components/tabs')).toBe(false);
    expect(isDocsLink(undefined)).toBe(false);
  });
});

describe('splitDocsLink', () => {
  it('sépare chemin et ancre, sans barre finale', () => {
    expect(splitDocsLink('/components/tabs/#api')).toEqual({ path: '/components/tabs', hash: 'api' });
    expect(splitDocsLink('/')).toEqual({ path: '/', hash: '' });
    expect(splitDocsLink('/features/chart?x=1')).toEqual({ path: '/features/chart', hash: '' });
  });
});
