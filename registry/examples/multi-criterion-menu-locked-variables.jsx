'use client';

/**
 * Colonnes fixées d'avance
 *
 * `lockedVariables` donne au menu une carte par colonne : la variable n'est plus
 * modifiable, et les cartes ne s'ajoutent ni ne se retirent. Le lecteur règle
 * l'opération, la valeur et le connecteur.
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

// Une carte par colonne, dans cet ordre
const COLUMNS = ['gdp', 'country'];

const MultiCriterionMenuLockedVariables = ({ locale, dictionary, operationLabels } = {}) => {
  // Conventions de date de la langue : masque, ordre de lecture, premier jour de semaine.
  const { intlLocale, dateMask, dateOrder, firstDayOfWeek } = formatsFor(locale);

  const { fields, loading, error } = useVariableMetadata();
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
      variablesLoading={loading}
      variablesError={error}
      lockedVariables={COLUMNS}
      showLabels
    />
  );
};

export default MultiCriterionMenuLockedVariables;
