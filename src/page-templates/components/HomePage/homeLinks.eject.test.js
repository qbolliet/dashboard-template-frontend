import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import homeData from '@config/content/home.json';

// =================================================================
// Accueil minimal écrit par `npm run eject` — propre au dépôt template
// =================================================================
// Ces vérifications lisent scripts/eject.js, qui se supprime lui-même : l'eject retire donc
// AUSSI ce fichier (cf. finalise() dans le script). Les vérifications valables dans les deux
// états du dépôt sont dans homeLinks.test.js.

const require = createRequire(import.meta.url);
const { collectHomeLinkProblems } = require('../../../../scripts/validate-config.js');
const {
  MINIMAL_SITE_CONFIG,
  MINIMAL_HOME_CONTENT,
  MINIMAL_CONTENT_PAGES,
} = require('../../../../scripts/eject.js');

describe('manifeste et accueil minimaux écrits par eject', () => {
  it('all point to a node of the minimal manifest', () => {
    expect(collectHomeLinkProblems(MINIMAL_SITE_CONFIG, MINIMAL_HOME_CONTENT)).toEqual([]);
  });

  it('does not accept the demo home against the minimal manifest', () => {
    expect(collectHomeLinkProblems(MINIMAL_SITE_CONFIG, homeData).length).toBeGreaterThan(0);
  });

  // validate:config vérifie la présence des fichiers sur disque ; avant l'eject ils
  // n'existent pas encore, d'où une comparaison avec ce que le script va ÉCRIRE.
  it('writes exactly the content files the minimal manifest names', () => {
    const named = MINIMAL_SITE_CONFIG.navigation.tree
      .filter((node) => node.type === 'content')
      .flatMap((node) => (typeof node.source === 'string' ? [node.source] : Object.values(node.source)))
      .map((source) => `config/content/${source}`);

    expect(named.length).toBeGreaterThan(0);
    expect(named.sort()).toEqual(Object.keys(MINIMAL_CONTENT_PAGES).sort());
  });
});
