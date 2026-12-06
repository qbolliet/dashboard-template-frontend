import { describe, it, expect } from 'vitest';
import { localizeText, isLocaleMap } from './localizeText';

describe('localizeText', () => {
  it('résout une carte { fr, en }, avec repli sur la référence', () => {
    expect(localizeText({ fr: 'Titre', en: 'Title' }, 'en', 'fr')).toBe('Title');
    expect(localizeText({ fr: 'Titre' }, 'en', 'fr')).toBe('Titre');
  });

  it('laisse passer chaînes, nombres, éléments React et objets ordinaires', () => {
    const element = <em>note</em>;
    const options = { format: 'number', decimals: 1 };

    expect(localizeText('Titre', 'en', 'fr')).toBe('Titre');
    expect(localizeText(3, 'en', 'fr')).toBe(3);
    expect(localizeText(null, 'en', 'fr')).toBeNull();
    expect(localizeText(element, 'en', 'fr')).toBe(element);
    expect(localizeText(options, 'en', 'fr')).toBe(options);
  });

  it("ne prend pour carte de langues qu'un objet dont toutes les clés sont des codes", () => {
    expect(isLocaleMap({ fr: 'a', 'pt-BR': 'b' })).toBe(true);
    expect(isLocaleMap({ fr: 'a', label: 'b' })).toBe(false);
    expect(isLocaleMap({})).toBe(false);
    expect(isLocaleMap(['fr'])).toBe(false);
  });
});
