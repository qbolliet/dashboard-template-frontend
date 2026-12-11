'use client';

/**
 * Critère de filtre unique
 *
 * `CriterionMenu` est contrôlé : `criterion` porte la variable, l'opération et
 * la valeur, et `onChange` renvoie l'objet complet. Le champ de saisie s'adapte
 * à la famille de type (`typeFamily`) et au drapeau `isCategorical` de la variable choisie ; les
 * opérations proposées sont celles que l'API accepte sur la colonne (`filterOperations`).
 *
 * @item filter
 * @item utils-locale
 */

// Importation des modules
import { useState } from 'react';
import CriterionMenu from '@/features/filter/components/CriterionMenu/CriterionMenu';
import { filterLabels } from '@/features/filter/utils/filterLabels';
import { useVariableMetadata, metadataToVariables } from '@/features/filter/sources/useVariableMetadata';
import { isNumericFamily } from '@/features/filter/utils/filterTypes';
import { formatsFor } from '@/utils/locale/formats';

// Les opérations proposées sont celles que l'API accepte sur la colonne (`filterOperations`
// dans ses métadonnées). Leurs libellés viennent de la prop `operationLabels` : un site les
// tire de config/filter/operations.json par `resolveOperationLabels`, dans la langue de la
// page. Sans elle, ce sont ceux du filtre (DEFAULT_OPERATION_LABELS,
// src/features/filter/utils/filterTypes.js).

// Le critère porte la famille de type de sa colonne (typeFamily + isCategorical) : le
// composant en déduit le widget de saisie. L'opération est une valeur de l'enum
// FilterOperation, en majuscules.
const INITIAL = {
  variable: 'gdp',
  operation: 'BETWEEN',
  value: { min: 100, max: 110 },
  typeFamily: 'NUMBER',
  isCategorical: false,
};

const CriterionMenuBasic = ({ locale, dictionary, operationLabels } = {}) => {
  // Conventions de date de la langue : masque, ordre de lecture, premier jour de semaine.
  const { intlLocale, dateMask, dateOrder, firstDayOfWeek } = formatsFor(locale);

  const [criterion, setCriterion] = useState(INITIAL);

  // Variables filtrables, tirées du schéma du catalogue. `loading` et `error` passent
  // au menu des variables, qui affiche « Chargement… » ou un message d'erreur plutôt
  // qu'une liste vide.
  const { fields, loading, error } = useVariableMetadata();
  const variables = metadataToVariables(fields).filter(
    (variable) => !variable.isCategorical && isNumericFamily(variable.typeFamily),
  );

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
      variables={variables}
      variablesLoading={loading}
      variablesError={error}
      showLabels
      validate
    />
  );
};

export default CriterionMenuBasic;
