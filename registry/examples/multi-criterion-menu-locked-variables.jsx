'use client';

/**
 * Colonnes fixées d'avance
 *
 * `lockedVariables` donne au menu une carte par colonne : la variable n'est plus
 * modifiable, et les cartes ne s'ajoutent ni ne se retirent. Le lecteur règle
 * l'opération, la valeur et le connecteur.
 *
 * @item filter
 */

// Importation des modules
import MultiCriterionMenu from '@/features/filter/components/MultiCriterionMenu/MultiCriterionMenu';
import { useVariableMetadata, metadataToVariables } from '@/features/filter/sources/useVariableMetadata';

// Une carte par colonne, dans cet ordre
const COLUMNS = ['gdp', 'country'];

const MultiCriterionMenuLockedVariables = () => {
  const { fields, loading, error } = useVariableMetadata();
  const variables = metadataToVariables(fields);

  return (
    <MultiCriterionMenu
      variables={variables}
      variablesLoading={loading}
      variablesError={error}
      lockedVariables={COLUMNS}
      showLabels
    />
  );
};

export default MultiCriterionMenuLockedVariables;
