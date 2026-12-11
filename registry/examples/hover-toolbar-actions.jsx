'use client';

/**
 * Actions révélées au survol
 *
 * L'hôte porte la classe `hover-toolbar-host` et un `position: relative`. La barre
 * apparaît à son survol ou quand le focus y entre. `done` confirme la copie un instant.
 *
 * @item hover-toolbar
 * @item toolbar-tools
 * @item icons
 */

// Importation des modules
import { useState } from 'react';
import HoverToolbar from '@/components/toolbar/HoverToolbar/HoverToolbar';
import { expandTool } from '@/components/toolbar/tools';
import { CopyIcon } from '@/components/icons';

const SERIES = 'annee;pib\n2022;2655\n2023;2822';

const HoverToolbarActions = ({ dictionary } = {}) => {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(SERIES);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const groups = [
    [{ id: 'copy', icon: <CopyIcon />, label: 'Copier les données', caption: 'CSV', done: copied, onClick: copy }],
    [expandTool({
      expanded,
      onClick: () => setExpanded(!expanded),
      // Libellés de l'outil dans la langue de la page ; sans eux, ceux de l'outil (anglais).
      expandLabel: dictionary?.chart?.expand,
      collapseLabel: dictionary?.chart?.collapse,
    })],
  ];

  return (
    <figure
      className="hover-toolbar-host"
      style={{
        position: 'relative',
        margin: 0,
        minHeight: expanded ? '14rem' : '9rem',
        padding: 'var(--spacing-lg)',
        border: '1px solid hsl(var(--color-border))',
        borderRadius: 'var(--border-radius-lg)',
      }}>
      <figcaption>PIB annuel, en milliards d&apos;euros</figcaption>
      <pre>{SERIES}</pre>
      <HoverToolbar groups={groups} label="Actions sur la série" />
    </figure>
  );
};

export default HoverToolbarActions;
