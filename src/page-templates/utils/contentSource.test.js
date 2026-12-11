import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { resolveContentSource } from './contentSource';

const ROOT = path.resolve('/projet');
const BASE = path.join(ROOT, 'config', 'content');

describe('resolveContentSource', () => {
  it('resolves a path relative to config/content/', () => {
    expect(resolveContentSource('pages/about.fr.md', ROOT)).toEqual({
      file: path.join(BASE, 'pages', 'about.fr.md'),
      format: 'md',
    });
  });

  it('derives the parse format from the extension', () => {
    expect(resolveContentSource('methodologie.mdx', ROOT).format).toBe('mdx');
  });

  it('refuses a path that leaves config/content/', () => {
    expect(() => resolveContentSource('../site.config.json.md', ROOT)).toThrow(/is outside/);
    expect(() => resolveContentSource('pages/../../../secret.md', ROOT)).toThrow(/is outside/);
    expect(() => resolveContentSource(path.resolve('/etc/passwd.md'), ROOT)).toThrow(/is outside/);
  });

  it('refuses an extension other than .md and .mdx', () => {
    expect(() => resolveContentSource('pages/about.txt', ROOT)).toThrow(/extension/);
    expect(() => resolveContentSource('home.json', ROOT)).toThrow(/extension/);
  });
});
