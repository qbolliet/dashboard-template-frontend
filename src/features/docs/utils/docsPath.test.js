import { describe, it, expect } from 'vitest';
import { docsPathOf } from './docsPath';

describe('docsPathOf', () => {
  it('retire le préfixe de langue et la barre finale', () => {
    expect(docsPathOf('/fr/components/stat-card', 'fr')).toBe('/components/stat-card');
    expect(docsPathOf('/en/components/stat-card/', 'en')).toBe('/components/stat-card');
  });

  it('ramène la racine de langue à /', () => {
    expect(docsPathOf('/fr', 'fr')).toBe('/');
    expect(docsPathOf('/fr/', 'fr')).toBe('/');
  });

  it("ne retire pas un segment qui ne fait que commencer comme la langue", () => {
    expect(docsPathOf('/french/page', 'fr')).toBe('/french/page');
  });
});
