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
import operations from '@config/filter/operations.json';
import { resolveOperationLabels } from '@/features/filter/utils/filterTypes';
import { DEFAULT_LOCALE } from '@/i18n/config';

// Libellés des opérations dans la langue par défaut (cf. multi-criterion-menu-basic)
const operationLabels = resolveOperationLabels(operations, DEFAULT_LOCALE, DEFAULT_LOCALE);

// Une carte par colonne, dans cet ordre
const COLUMNS = ['gdp', 'country'];

const MultiCriterionMenuLockedVariables = () => {
  const { fields } = useVariableMetadata();
  const variables = metadataToVariables(fields);

  // Les cartes sont construites au montage : sans les métadonnées, elles n'auraient ni
  // type ni opération.
  if (variables.length === 0) return null;

  return (
    <MultiCriterionMenu
      variables={variables}
      operationLabels={operationLabels}
      lockedVariables={COLUMNS}
      showLabels
    />
  );
};

export default MultiCriterionMenuLockedVariables;
