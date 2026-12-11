'use client';

/**
 * Valeurs indépendantes des autres critères
 *
 * Par défaut, chaque carte d'un `MultiCriterionMenu` ne propose que les valeurs encore
 * atteignables compte tenu des autres critères : options de menu, piste de slider.
 * `dependentValues={false}` rend à chaque carte les valeurs de toute la colonne.
 *
 * @item filter
 * @item utils-locale
 */

// Importation des modules
import MultiCriterionMenu from '@/features/filter/components/MultiCriterionMenu/MultiCriterionMenu';
import { filterLabels } from '@/features/filter/utils/filterLabels';
import { connectorsFrom } from '@/features/filter/utils/filterTypes';
import { useVariableMetadata, metadataToVariables } from '@/features/filter/sources/useVariableMetadata';
import { formatsFor } from '@/utils/locale/formats';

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

const MultiCriterionMenuIndependentValues = ({ locale, dictionary, operationLabels } = {}) => {
  // Conventions de date de la langue : masque, ordre de lecture, premier jour de semaine.
  const { intlLocale, dateMask, dateOrder, firstDayOfWeek } = formatsFor(locale);

  const { fields } = useVariableMetadata();
  const variables = metadataToVariables(fields);

  return (
    <MultiCriterionMenu
      labels={filterLabels(dictionary)}
      operationLabels={operationLabels}
      connectorOptions={connectorsFrom(dictionary?.filter)}
      intlLocale={intlLocale}
      dateMask={dateMask}
      dateOrder={dateOrder}
      firstDayOfWeek={firstDayOfWeek}
      variables={variables}
      defaultCriteria={DEFAULT_CRITERIA}
      dependentValues={false}
      showSlider
      showLabels
    />
  );
};

export default MultiCriterionMenuIndependentValues;
