'use client';

/**
 * Filtre composé et clause SQL
 *
 * `MultiCriterionMenu` combine plusieurs critères par connecteurs logiques et
 * parenthèses. Son `onChange` renvoie
 * `{ criteria, tree, balanced, serial, structuredFilters }` : `structuredFilters` part à
 * l'API, et `treeToSQL` transforme l'arbre en clause `WHERE` à afficher.
 *
 * @item filter
 * @item utils-locale
 */

// Importation des modules
import { useState } from 'react';
import MultiCriterionMenu from '@/features/filter/components/MultiCriterionMenu/MultiCriterionMenu';
import { filterLabels } from '@/features/filter/utils/filterLabels';
import { connectorsFrom } from '@/features/filter/utils/filterTypes';
import { useVariableMetadata, metadataToVariables } from '@/features/filter/sources/useVariableMetadata';
import { treeToSQL } from '@/features/filter/utils/filterEngine';
import { formatsFor } from '@/utils/locale/formats';

// Les opérations proposées sont celles que l'API accepte sur la colonne (`filterOperations`
// dans ses métadonnées). Leurs libellés viennent de la prop `operationLabels` : un site les
// tire de config/filter/operations.json par `resolveOperationLabels`, dans la langue de la
// page. Sans elle, ce sont ceux du filtre (DEFAULT_OPERATION_LABELS,
// src/features/filter/utils/filterTypes.js).

// Chaque feuille de l'arbre porte un drapeau `complete` : un critère auquel il
// manque la variable, l'opération ou la valeur produit un « ? » dans le SQL.
const isComplete = (node) =>
  node.type === 'criterion' ? node.complete : node.children.every(isComplete);

const MultiCriterionMenuBasic = ({ locale, dictionary, operationLabels } = {}) => {
  // Conventions de date de la langue : masque, ordre de lecture, premier jour de semaine.
  const { intlLocale, dateMask, dateOrder, firstDayOfWeek } = formatsFor(locale);

  const [result, setResult] = useState(null);

  // `loading` et `error` passent au menu des variables de chaque carte.
  const { fields, loading, error } = useVariableMetadata();
  const variables = metadataToVariables(fields);

  // `balanced` dit si les parenthèses se referment : une clause déséquilibrée
  // n'est pas traduisible en SQL, un critère incomplet non plus.
  const sql = result?.balanced && isComplete(result.tree) ? treeToSQL(result.tree) : '';

  return (
    <>
      <MultiCriterionMenu
        labels={filterLabels(dictionary)}
        operationLabels={operationLabels}
        connectorOptions={connectorsFrom(dictionary?.filter)}
        intlLocale={intlLocale}
        dateMask={dateMask}
        dateOrder={dateOrder}
        firstDayOfWeek={firstDayOfWeek}
        variables={variables}
        variablesLoading={loading}
        variablesError={error}
        onChange={setResult}
        showLabels
        validate
      />
      {sql && <pre>WHERE {sql}</pre>}
    </>
  );
};

export default MultiCriterionMenuBasic;
