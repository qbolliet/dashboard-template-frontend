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
 */

// Importation des modules
import { useState } from 'react';
import CriterionMenu from '@/features/filter/components/CriterionMenu/CriterionMenu';
import { useVariableMetadata, metadataToVariables } from '@/features/filter/sources/useVariableMetadata';
import { isNumericFamily } from '@/features/filter/utils/filterTypes';

// Les opérations proposées sont celles que l'API accepte sur la colonne (`filterOperations`
// dans ses métadonnées). Sans prop `operationLabels`, leurs libellés sont ceux du filtre
// (DEFAULT_OPERATION_LABELS, src/features/filter/utils/filterTypes.js). Un site passe les
// siens, tirés de config/filter/operations.json par `resolveOperationLabels`.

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

const CriterionMenuBasic = () => {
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
