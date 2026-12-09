'use client';

/**
 * Page de détail
 *
 * Un menu de filtres, puis deux onglets : « Graphique » et « Données ». Un seul filtre
 * pilote les deux. Le `FilterNode` du menu et les filtres de colonne du tableau sont réunis
 * en ET, puis envoyés à l'API en `structuredFilters` : le graphique est tracé depuis les
 * agrégats de tout le jeu filtré (`useAggregatedChart`), le tableau affiche ses lignes en mode
 * distant et fait trier l'API. L'encodage du graphique est déduit du schéma de colonnes
 * (`deriveEncoding`). Tout l'état vit au-dessus des onglets : il survit au changement d'onglet.
 *
 * @of pages
 * @item pages
 * @item filter
 * @item chart
 * @item table
 * @item tabs
 */

// Importation des modules
import { useState } from 'react';
import { Tabs, TabList, Tab, TabPanels, TabPanel } from '@/components/ui';
import { ChartIcon, TableIcon } from '@/components/icons';
import { Chart, useAggregatedChart } from '@/features/chart';
import { Table, useFactTableWithMetadata } from '@/features/table';
import MultiCriterionMenu from '@/features/filter/components/MultiCriterionMenu/MultiCriterionMenu';
import { metadataToVariables } from '@/features/filter/sources/useVariableMetadata';
import { andNodes, columnCriteria } from '@/features/filter/utils/filterEngine';
import { resolveOperationLabels } from '@/features/filter/utils/filterTypes';
import { DEFAULT_LOCALE } from '@/i18n/config';
import operations from '@config/filter/operations.json';
import { deriveEncoding } from '@/page-templates/utils/deriveEncoding';
import PageBody from '@/page-templates/components/PageBody/PageBody';
import PageHeader from '@/page-templates/components/PageHeader/PageHeader';

const TITLE = 'Indicateurs macroéconomiques';

// Libellés des opérations du menu, indexés par valeur de l'enum FilterOperation de l'API.
// Un libellé peut être `{ fr, en }` : on l'aplatit avant de le passer au menu, qui n'attend
// que des chaînes.
const operationLabels = resolveOperationLabels(operations, DEFAULT_LOCALE, DEFAULT_LOCALE);

const PageDetail = () => {
  // Résultat du menu de filtres : `structuredFilters` est le FilterNode prêt pour l'API
  // (critères incomplets omis, parenthèses non équilibrées → aucun filtre).
  const [filter, setFilter] = useState(null);
  // Sélections des filtres de colonne du tableau, par nom de colonne.
  const [columnFilters, setColumnFilters] = useState({});
  // Tri du tableau (`{ key, dir }`), envoyé à l'API : trier la page chargée n'ordonnerait
  // que ses 100 lignes, pas le jeu filtré.
  const [tableSort, setTableSort] = useState(null);

  // Schéma des colonnes : requête non filtrée. Sans filtre ni tri, la requête filtrée
  // ci-dessous a la même clé SWR : aucune requête de plus.
  const baseline = useFactTableWithMetadata();
  const schema = baseline.columnsMetadata;

  // UN SEUL filtre pour toute la page : celui du menu, et les filtres de colonne en ET.
  const menuNode = filter?.structuredFilters ?? null;
  const tableColumns = schema.map(({ name, typeFamily }) => ({ key: name, typeFamily }));
  const structuredFilters = andNodes(menuNode, columnCriteria(columnFilters, tableColumns));

  // Lignes du tableau, sous le filtre et dans l'ordre demandés.
  const sort = tableSort ? [{ field: tableSort.key, order: tableSort.dir.toUpperCase() }] : undefined;
  const { data, error } = useFactTableWithMetadata({ structuredFilters, sort });

  // Le schéma décide de ce qui est tracé : première date en x, première mesure continue
  // en y, première dimension catégorielle en hue. `labels` nomme ici les AXES.
  const { x, y, hue, labels: axisLabels, format, grain } = deriveEncoding(schema);

  // Agrégats de l'API pour les tracés qui regroupent (lignes, barres, heatmap), calculés
  // sur tout le jeu filtré avec l'agrégation déclarée de la mesure.
  const chart = useAggregatedChart({
    x,
    measures: y ? [y] : [],
    hue,
    fields: schema,
    fill: 'line',
    grain,
    structuredFilters,
  });
  const chartLabels = chart.mode === 'server' && chart.chartProps.labels ? chart.chartProps.labels : axisLabels;

  // Requête filtrée ou agrégats refusés par l'API (filtre invalide…).
  const failure = error ?? chart.error;

  if (baseline.error) {
    return <p role="alert">Erreur de chargement : {String(baseline.error.message ?? baseline.error)}</p>;
  }

  return (
    <PageBody>
      <PageHeader
        name={TITLE}
        description="Filtrez les observations, puis lisez-les en graphique ou en tableau."
      />

      <MultiCriterionMenu
        variables={metadataToVariables(schema)}
        operationLabels={operationLabels}
        onChange={setFilter}
      />

      {/* Filtre refusé par l'API : le menu reste en place pour que le lecteur le corrige. */}
      {failure && <p role="alert">Erreur de chargement : {String(failure.message ?? failure)}</p>}

      <Tabs defaultValue="graphique">
        <TabList label={`Vues de ${TITLE}`}>
          <Tab value="graphique" icon={<ChartIcon />}>Graphique</Tab>
          <Tab value="donnees" icon={<TableIcon />}>Données</Tab>
        </TabList>

        <TabPanels>
          <TabPanel value="graphique">
            {/* <Chart> exige un `y` : tant que le schéma n'est pas chargé, ou s'il n'a
                aucune mesure continue, une phrase le remplace. */}
            {y ? (
              <Chart
                {...chart.chartProps}
                format={format}
                labels={chartLabels}
                title={TITLE}
                height={380}
              />
            ) : (
              <p>{baseline.loading ? 'Chargement du graphique…' : 'Aucune mesure continue à tracer.'}</p>
            )}
          </TabPanel>

          <TabPanel value="donnees">
            {/* Mode distant : `onColumnFiltersChange` fait remonter les sélections, que
                la page convertit en critères et ajoute au filtre envoyé à l'API. */}
            <Table
              title={TITLE}
              data={data}
              columnsMetadata={schema}
              columnFilters={columnFilters}
              onColumnFiltersChange={setColumnFilters}
              onSortChange={setTableSort}
              queryHint={{ operation: 'getFactTableWithMetadata', limit: 100, structuredFilters: menuNode }}
            />
          </TabPanel>
        </TabPanels>
      </Tabs>
    </PageBody>
  );
};

export default PageDetail;
