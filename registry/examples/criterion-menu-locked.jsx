'use client';

/**
 * Critère figé sur une colonne
 *
 * `lockedVariable` désactive le select Variable : la carte reste utilisable
 * (opération, valeur) mais ne porte plus que sur la colonne déjà choisie.
 * Utile pour un filtre de dashboard fixé sur une colonne (ex. un widget qui
 * ne doit jamais filtrer sur autre chose que « gdp »).
 *
 * @item filter
 */

// Importation des modules
import { useState } from 'react';
import CriterionMenu from '@/features/filter/components/CriterionMenu/CriterionMenu';

// Une seule variable proposée : le select est désactivé, mais reste cohérent avec les
// métadonnées attendues par CriterionMenu (typeFamily, isCategorical, filterOperations —
// écrites ici à la main, d'ordinaire issues de metadataToVariables).
const VARIABLES = [
  {
    value: 'gdp',
    label: 'PIB',
    typeFamily: 'NUMBER',
    isCategorical: false,
    filterOperations: ['EQ', 'GT', 'GTE', 'LT', 'LTE', 'BETWEEN'],
  },
];

const INITIAL = {
  variable: 'gdp',
  operation: 'BETWEEN',
  value: { min: 100, max: 110 },
  typeFamily: 'NUMBER',
  isCategorical: false,
};

const CriterionMenuLocked = () => {
  const [criterion, setCriterion] = useState(INITIAL);

  return (
    <CriterionMenu
      criterion={criterion}
      onChange={setCriterion}
      variables={VARIABLES}
      lockedVariable
      showLabels
      validate
    />
  );
};

export default CriterionMenuLocked;
