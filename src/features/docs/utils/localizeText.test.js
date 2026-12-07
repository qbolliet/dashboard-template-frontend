// Importation des modules
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { localizeText } from './localizeText';

describe('localizeText', () => {
    it('choisit la chaîne de la langue demandée, puis celle de référence', () => {
        const label = { fr: 'Titre', en: 'Title' };
        expect(localizeText(label, 'en', 'fr')).toBe('Title');
        expect(localizeText(label, 'de', 'fr')).toBe('Titre');
        expect(localizeText({ fr: 'Titre', en: '  ' }, 'en', 'fr')).toBe('Titre');
    });

    it('rend l’élément React d’une carte, comme les `hint` des playgrounds', () => {
        const fr = createElement('span', null, 'Survolez');
        const en = createElement('span', null, 'Hover');
        expect(localizeText({ fr, en }, 'en', 'fr')).toBe(en);
        expect(localizeText({ fr }, 'en', 'fr')).toBe(fr);
    });

    it('laisse passer tout ce qui n’est pas une carte de langues', () => {
        const node = createElement('span', null, 'Libre');
        expect(localizeText(node, 'fr', 'fr')).toBe(node);
        expect(localizeText('Titre', 'en', 'fr')).toBe('Titre');
        expect(localizeText(3, 'en', 'fr')).toBe(3);
    });
});
