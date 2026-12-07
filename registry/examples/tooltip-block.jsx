'use client';

/**
 * Infobulle sur une ligne pleine largeur, activable
 *
 * `block` étend l'ancre à toute la largeur, pour envelopper une ligne entière. `disabled`
 * rend l'enfant seul, sans bulle ni élément supplémentaire.
 *
 * @item tooltip
 */

// Importation des modules
import { useState } from 'react';
import Tooltip from '@/components/filter/Tooltip/Tooltip';

const TooltipBlock = () => {
  const [help, setHelp] = useState(true);

  return (
    <>
      <label>
        <input type="checkbox" checked={help} onChange={(e) => setHelp(e.target.checked)} />{' '}
        Afficher l&apos;aide
      </label>
      <Tooltip block disabled={!help} content="Solde des administrations publiques" position="bottom">
        <button
          type="button"
          style={{ width: '100%', padding: 'var(--spacing-sm)', border: '1px solid hsl(var(--color-border))' }}>
          Déficit public
        </button>
      </Tooltip>
    </>
  );
};

export default TooltipBlock;
