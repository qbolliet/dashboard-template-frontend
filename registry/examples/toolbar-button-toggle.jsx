'use client';

/**
 * Bouton à bascule seul
 *
 * `ToolbarButton` s'utilise hors d'une barre flottante. Passer `active` en fait un
 * bouton à bascule, annoncé enfoncé ou relâché. `disabled` le grise.
 *
 * @item toolbar-button
 * @item icons
 */

// Importation des modules
import { useState } from 'react';
import ToolbarButton from '@/components/toolbar/ToolbarButton/ToolbarButton';
import { FilterIcon, LayersIcon, DownloadIcon } from '@/components/icons';

const ToolbarButtonToggle = () => {
  const [filtered, setFiltered] = useState(false);
  const [stacked, setStacked] = useState(true);

  return (
    <>
      <p style={{ display: 'flex', justifyContent: 'center', gap: 'var(--spacing-sm)' }}>
        <ToolbarButton icon={<FilterIcon />} label="Filtrer" active={filtered} onClick={() => setFiltered(!filtered)} />
        <ToolbarButton icon={<LayersIcon />} label="Empiler" caption="Piles" active={stacked} onClick={() => setStacked(!stacked)} />
        <ToolbarButton icon={<DownloadIcon />} label="Export indisponible" disabled />
      </p>
      <p style={{ textAlign: 'center' }}>
        Filtre {filtered ? 'actif' : 'inactif'}, empilement {stacked ? 'actif' : 'inactif'}
      </p>
    </>
  );
};

export default ToolbarButtonToggle;
