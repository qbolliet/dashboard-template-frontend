'use client';

/**
 * Tableau filtré par un MultiCriterionMenu
 *
 * Le menu de critères et le tableau se branchent par une seule prop : la sortie
 * structurée de `onChange` alimente `defaultFilter`. Les variables filtrables
 * se dérivent des métadonnées de colonnes, clé primaire exclue. Les lignes étant
 * statiques, le tableau applique lui-même le filtre côté client ; branché sur l'API,
 * c'est `toFilterNode` qui le convertit en `structuredFilters` (cf. `table-api`).
 *
 * @item table
 * @item filter
 * @item utils-locale
 */

// Importation des modules
import { useState } from 'react';
import Table from '@/features/table/components/Table';
import MultiCriterionMenu from '@/features/filter/components/MultiCriterionMenu/MultiCriterionMenu';
import { filterLabels } from '@/features/filter/utils/filterLabels';
import { connectorsFrom } from '@/features/filter/utils/filterTypes';
import factTable from '@/lib/api/fixtures/factTable.json';
import { metadataToVariables } from '@/features/filter/sources/useVariableMetadata';
import { formatsFor } from '@/utils/locale/formats';

const { data: rows, columnsMetadata } = factTable;

// Variables du menu : metadataToVariables garde le nom, le libellé, la famille de type et
// les opérations acceptées de chaque colonne. La clé primaire n'est pas un critère utile ici.
const variables = metadataToVariables(columnsMetadata.filter((column) => !column.isPrimaryKey));

const TableWithFilter = ({ locale, dictionary, operationLabels } = {}) => {
  const [filter, setFilter] = useState(null);
  // Conventions de date de la langue : masque, ordre de lecture, premier jour de semaine.
  const { intlLocale, dateMask, dateOrder, firstDayOfWeek } = formatsFor(locale);

  return (
    <>
      <MultiCriterionMenu
        variables={variables}
        onChange={setFilter}
        labels={filterLabels(dictionary)}
        operationLabels={operationLabels}
        connectorOptions={connectorsFrom(dictionary?.filter)}
        intlLocale={intlLocale}
        dateMask={dateMask}
        dateOrder={dateOrder}
        firstDayOfWeek={firstDayOfWeek}
      />
      <Table
        locale={locale}
        labels={dictionary?.table}
        title="Indicateurs — filtre en direct"
        data={rows}
        columnsMetadata={columnsMetadata}
        defaultFilter={filter}
      />
    </>
  );
};

export default TableWithFilter;
