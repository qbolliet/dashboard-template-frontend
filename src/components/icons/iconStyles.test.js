import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Une feuille que son composant n'importe pas n'entre jamais dans le bundle : ses classes
// restent sans effet, sans la moindre erreur. Les partiels (`_x.scss`) sont exclus, ils
// sont `@use`-és par une autre feuille.
const stylesheets = readdirSync(__dirname, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap(({ name }) =>
        readdirSync(path.join(__dirname, name))
            .filter((file) => file.endsWith('.scss') && !file.startsWith('_'))
            .map((file) => [name, file]),
    );

describe('icons — feuilles de style', () => {
    it.each(stylesheets)('%s imports %s', (folder, file) => {
        const source = readFileSync(path.join(__dirname, folder, `${folder}.js`), 'utf8');

        expect(source).toContain(`import './${file}';`);
    });
});
