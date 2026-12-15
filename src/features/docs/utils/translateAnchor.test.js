import { describe, it, expect } from 'vitest';
import { translateAnchor } from './translateAnchor';

const FR = [{ id: 'apercu' }, { id: 'comportements' }, { id: 'api' }];
const EN = [{ id: 'preview' }, { id: 'behaviors' }, { id: 'api' }];

describe('translateAnchor', () => {
    it('maps a section to the section at the same position', () => {
        expect(translateAnchor('#comportements', FR, EN)).toBe('#behaviors');
    });

    it('keeps an anchor that already exists in the target language', () => {
        expect(translateAnchor('#api', FR, EN)).toBe('#api');
    });

    it('accepts an anchor without its leading hash', () => {
        expect(translateAnchor('apercu', FR, EN)).toBe('#preview');
    });

    it('decodes an encoded anchor before looking it up', () => {
        expect(translateAnchor('#%C3%A9tape', [{ id: 'étape' }], [{ id: 'step' }])).toBe('#step');
    });

    it('drops an unknown anchor or a section without counterpart', () => {
        expect(translateAnchor('#nowhere', FR, EN)).toBe('');
        expect(translateAnchor('#api', [{ id: 'a' }, { id: 'b' }, { id: 'api' }], [{ id: 'x' }])).toBe('');
    });

    it('returns an empty string without an anchor', () => {
        expect(translateAnchor('', FR, EN)).toBe('');
        expect(translateAnchor(undefined, FR, EN)).toBe('');
    });
});
