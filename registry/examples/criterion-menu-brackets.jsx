'use client';

/**
 * Crochets de regroupement
 *
 * `parentheses` fait apparaître deux boutons crochet de part et d'autre de la
 * carte, qui portent `bracketLeft` / `bracketRight` dans le critère — la
 * granularité que `MultiCriterionMenu` combine ensuite pour équilibrer une
 * expression logique. Le panneau JSON ci-dessous rend visible ce que les clics
 * changent réellement dans l'état.
 *
 * Les boutons crochets encadrent la carte. Au repos ils sont quasi invisibles ;
 * cliqués, ils deviennent actifs.
 *
 * @item filter
 */

// Importation des modules
import { useState } from 'react';
import CriterionMenu from '@/features/filter/components/CriterionMenu/CriterionMenu';

// Variable catégorielle : le widget (menu de valeurs) découle de `isCategorical`, quelle que
// soit sa famille de type ; les opérations offertes sont l'intersection de
// `filterOperations` (côté API) et de ce que ce widget sait saisir (cf. resolveOperations).
const VARIABLES = [
  {
    value: 'indicator',
    label: 'Indicateur',
    typeFamily: 'TEXT',
    isCategorical: true,
    filterOperations: ['EQ', 'IN', 'NOT_IN'],
  },
];

const INITIAL = {
  variable: 'indicator',
  operation: 'IN',
  value: [],
  typeFamily: 'TEXT',
  isCategorical: true,
  bracketLeft: false,
  bracketRight: false,
};

const CriterionMenuBrackets = () => {
  const [criterion, setCriterion] = useState(INITIAL);

  return (
    <>
      <CriterionMenu
        criterion={criterion}
        onChange={setCriterion}
        variables={VARIABLES}
        parentheses
        showLabels
      />
      <pre>{JSON.stringify({ bracketLeft: criterion.bracketLeft, bracketRight: criterion.bracketRight }, null, 2)}</pre>
    </>
  );
};

export default CriterionMenuBrackets;
