'use client';

/**
 * Valeurs indépendantes des autres critères
 *
 * Par défaut, chaque carte d'un `MultiCriterionMenu` ne propose que les valeurs encore
 * atteignables compte tenu des autres critères : options de menu, piste de slider.
 * `dependentValues={false}` rend à chaque carte les valeurs de toute la colonne.
 *
 * @item filter
 */

// Importation des modules
import MultiCriterionMenu from '@/features/filter/components/MultiCriterionMenu/MultiCriterionMenu';
import { useVariableMetadata, metadataToVariables } from '@/features/filter/sources/useVariableMetadata';

// « PIB > 105 ET pays dans (…) » : avec les valeurs dépendantes, le menu des pays ne
// proposerait que les pays dont une observation dépasse 105. Indépendantes, il les propose
// tous, comme un menu isolé.
const DEFAULT_CRITERIA = [
  { variable: 'gdp', operation: 'GT', value: '105', typeFamily: 'NUMBER' },
  {
    variable: 'country', operation: 'IN', value: [], typeFamily: 'TEXT',
    isCategorical: true, connectorBefore: 'AND',
  },
];

const MultiCriterionMenuIndependentValues = () => {
  const { fields } = useVariableMetadata();
  const variables = metadataToVariables(fields);

  return (
    <MultiCriterionMenu
      variables={variables}
      defaultCriteria={DEFAULT_CRITERIA}
      dependentValues={false}
      showSlider
      showLabels
    />
  );
};

export default MultiCriterionMenuIndependentValues;
