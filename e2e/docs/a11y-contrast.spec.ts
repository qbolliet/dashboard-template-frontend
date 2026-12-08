import { test } from '@playwright/test';
import { CONTRAST_THEMES, expectReadableContrast } from '../helpers/contrast';
import type { ContrastPage } from '../helpers/contrast';

// =================================================================
// CONTRASTE WCAG AA — pages de la documentation, clair et sombre
// =================================================================
// La méthode de mesure et ses limites sont décrites dans e2e/helpers/contrast.ts. Les
// trois pages retenues concentrent ce que la doc ajoute au site : pastilles de tokens,
// tableau des props, blocs de code et cadres d'aperçu.

const PAGES: ContrastPage[] = [
  { label: 'StatCard (pastilles, props, code)', path: '/fr/components/stat-card', ready: 'main' },
  { label: 'Chart (playground, code)', path: '/fr/features/chart', ready: 'main' },
  { label: 'Personnaliser le thème (aperçus, code)', path: '/fr/design-system/customization', ready: 'main' },
];

for (const target of PAGES) {
  for (const theme of CONTRAST_THEMES) {
    test(`${target.label} — ${theme}`, async ({ page }) => {
      await expectReadableContrast(page, target, theme);
    });
  }
}
