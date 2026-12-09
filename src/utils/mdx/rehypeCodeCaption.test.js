import { describe, it, expect } from 'vitest';
import rehypeCodeCaption, { captionFromMeta } from './rehypeCodeCaption.mjs';

describe('captionFromMeta', () => {
    it('reads a double-quoted title', () => {
        expect(captionFromMeta('title="src/a.js"')).toBe('src/a.js');
    });

    it('reads a single-quoted title next to other words', () => {
        expect(captionFromMeta("showLines title='.env.local'")).toBe('.env.local');
    });

    it('returns null without a title', () => {
        expect(captionFromMeta(undefined)).toBeNull();
        expect(captionFromMeta('showLines')).toBeNull();
    });
});

describe('rehypeCodeCaption', () => {
    it('sets data-caption on nested <code> elements that carry a title', () => {
        const code = { type: 'element', tagName: 'code', properties: { className: ['language-js'] }, data: { meta: 'title="a.js"' }, children: [] };
        const bare = { type: 'element', tagName: 'code', properties: {}, children: [] };
        const tree = { type: 'root', children: [{ type: 'element', tagName: 'div', children: [{ type: 'element', tagName: 'pre', children: [code] }, bare] }] };

        rehypeCodeCaption()(tree);

        expect(code.properties['data-caption']).toBe('a.js');
        expect(code.properties.className).toEqual(['language-js']);
        expect(bare.properties['data-caption']).toBeUndefined();
    });
});
