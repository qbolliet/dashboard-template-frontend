import { describe, it, expect } from 'vitest';
import { installCommand } from './installCommand';

describe('installCommand', () => {
    it("pointe sur l'URL absolue de l'item", () => {
        expect(installCommand('http://localhost:3001', 'stat-card'))
            .toBe('npx shadcn@latest add http://localhost:3001/r/stat-card.json');
    });

    it('tolère un slash final dans la base', () => {
        expect(installCommand('https://exemple.org/docs/', 'chart'))
            .toBe('npx shadcn@latest add https://exemple.org/docs/r/chart.json');
    });
});
