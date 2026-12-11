'use client';

/**
 * Menus chaînés par un périmètre
 *
 * Le second menu reçoit la sélection du premier sous forme de `scopeFilters` : un
 * `FilterNode`, la forme de `structuredFilters` dans l'API. Il ne liste alors que les
 * secteurs présents pour les sources choisies. Un secteur déjà coché que le nouveau
 * périmètre exclut reste sélectionné et reste décochable.
 *
 * @item select-menu
 */

// Importation des modules
import { useState } from 'react';
import SelectMenu from '@/components/filter/SelectMenu/SelectMenu';

const SelectMenuScoped = ({ dictionary } = {}) => {
  const [sources, setSources] = useState([]);
  const [sectors, setSectors] = useState([]);

  // Sans source choisie, aucun périmètre : le second menu liste toute la colonne.
  const scope = sources.length
    ? { children: [{ criterion: { variable: 'source', operation: 'IN', value: sources.map((s) => s.value) } }] }
    : undefined;

  return (
    <>
      <SelectMenu
        labels={dictionary?.selectMenu}
        catalog="catalogue"
        fieldName="source"
        allowMulti
        value={sources}
        onChange={setSources}
        placeholder="Choisir des sources…"
      />
      <SelectMenu
        labels={dictionary?.selectMenu}
        catalog="catalogue"
        fieldName="sector"
        allowMulti
        scopeFilters={scope}
        value={sectors}
        onChange={setSectors}
        placeholder="Choisir des secteurs…"
      />
    </>
  );
};

export default SelectMenuScoped;
