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
 * @item utils-locale
 */

// Importation des modules
import { useState } from 'react';
import CriterionMenu from '@/features/filter/components/CriterionMenu/CriterionMenu';
import { filterLabels } from '@/features/filter/utils/filterLabels';
import { formatsFor } from '@/utils/locale/formats';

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

const CriterionMenuLocked = ({ locale, dictionary, operationLabels } = {}) => {
  // Conventions de date de la langue : masque, ordre de lecture, premier jour de semaine.
  const { intlLocale, dateMask, dateOrder, firstDayOfWeek } = formatsFor(locale);

  const [criterion, setCriterion] = useState(INITIAL);

  return (
    <CriterionMenu
      labels={filterLabels(dictionary)}
      operationLabels={operationLabels}
      intlLocale={intlLocale}
      dateMask={dateMask}
      dateOrder={dateOrder}
      firstDayOfWeek={firstDayOfWeek}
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
