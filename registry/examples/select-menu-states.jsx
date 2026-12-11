'use client';

/**
 * Chargement et erreur d'une liste chargée par l'appelant
 *
 * Un appelant qui charge lui-même ses `options` transmet son état par `loading` et
 * `error`. Ouvrez chaque menu : le premier affiche « Chargement… » sous
 * `aria-busy="true"`, le second son message d'erreur. Chaque menu reçoit un `id`, et le
 * `<label htmlFor>` placé au-dessus lui donne son nom accessible.
 *
 * @item select-menu
 */

// Importation des modules
import { useId, useState } from 'react';
import SelectMenu from '@/components/filter/SelectMenu/SelectMenu';

const SelectMenuStates = ({ dictionary } = {}) => {
  const [selection, setSelection] = useState([]);
  const loadingId = useId();
  const errorId = useId();

  return (
    <>
      <label htmlFor={loadingId}>Pays (chargement en cours)</label>
      <SelectMenu
        labels={dictionary?.selectMenu}
        id={loadingId}
        options={[]}
        loading
        value={selection}
        onChange={setSelection}
        placeholder="Choisir un pays…"
      />
      <label htmlFor={errorId}>Pays (échec du chargement)</label>
      <SelectMenu
        labels={dictionary?.selectMenu}
        id={errorId}
        options={[]}
        error
        value={selection}
        onChange={setSelection}
        placeholder="Choisir un pays…"
      />
    </>
  );
};

export default SelectMenuStates;
