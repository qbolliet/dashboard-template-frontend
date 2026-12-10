import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import ToolbarButton from './ToolbarButton';

afterEach(cleanup);

describe('ToolbarButton — nom accessible et infobulle', () => {
    it('uses label as the accessible name and hides the tooltip copy from assistive tech', () => {
        const { container } = render(<ToolbarButton icon={<svg />} label="Exporter" />);
        expect(screen.getByRole('button', { name: 'Exporter' })).toBeInTheDocument();
        expect(container.querySelector('.toolbar-tooltip')).toHaveAttribute('aria-hidden', 'true');
    });

    it('reveals the tooltip on keyboard focus as well as on hover', () => {
        // jsdom ne calcule pas :focus-visible : on vérifie la règle dans la feuille de style.
        const scss = readFileSync('src/components/toolbar/ToolbarButton/ToolbarButton.scss', 'utf8');
        expect(scss).toMatch(/\.toolbar-btn:hover \.toolbar-tooltip,\s*\.toolbar-btn:focus-visible \.toolbar-tooltip\s*\{\s*opacity:\s*1/);
    });
});
