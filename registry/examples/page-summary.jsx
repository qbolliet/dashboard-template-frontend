'use client';

/**
 * Page de synthèse
 *
 * Une rangée d'indicateurs, puis le tableau des données. Les quatre chiffres viennent d'UNE
 * requête `getAggregates` sans `groupBy` : elle rend une seule ligne, qui porte chaque
 * agrégat de la mesure sous son alias et le nombre de lignes (`row_count`). Les valeurs sont
 * formatées d'après les métadonnées de la colonne (unité, `displayFormat`), comme dans le
 * tableau. Le tableau est en mode statique : il trie et filtre les lignes chargées.
 *
 * @of pages
 * @item pages
 * @item stat-card
 * @item card-grid
 * @item chart
 * @item table
 * @item utils-locale
 */

// Importation des modules
import CardGrid from '@/components/ui/CardGrid/CardGrid';
import StatCard from '@/components/ui/StatCard/StatCard';
import { useAggregates } from '@/features/chart';
import { Table, useFactTableWithMetadata } from '@/features/table';
import { formatValue } from '@/utils/format/formatValue';
import { intlLocaleFor } from '@/utils/locale/formats';
import PageBody from '@/page-templates/components/PageBody/PageBody';
import PageHeader from '@/page-templates/components/PageHeader/PageHeader';

// Mesure résumée en tête de page, et les agrégats qui la résument. Chacun reçoit un alias,
// sous lequel l'API rend sa valeur : la ligne unique de getAggregates se lit alors comme un
// objet.
const MEASURE = 'gdp';
const STATS = [
  { aggregation: 'AVG', title: 'Moyenne' },
  { aggregation: 'MIN', title: 'Minimum' },
  { aggregation: 'MAX', title: 'Maximum' },
];
const AGGREGATES = STATS.map(({ aggregation }) => ({
  measure: MEASURE,
  aggregation,
  alias: `${MEASURE}_${aggregation.toLowerCase()}`,
}));

const PageSummary = ({ locale, dictionary } = {}) => {
  // Lignes et métadonnées de colonnes : celles de la mesure donnent aux cartes leur
  // libellé (`label`) et leur format (`unit`, `displayFormat`).
  // Nombres dans les conventions de la langue de la page.
  const intlLocale = intlLocaleFor(locale);

  const { data, columnsMetadata, loading, error } = useFactTableWithMetadata();
  const field = columnsMetadata.find(({ name }) => name === MEASURE);

  // Quatre chiffres, une requête : sans `groupBy`, l'API agrège tout le jeu en une ligne.
  // `includeRowCount` y ajoute le nombre de lignes retenues.
  const summary = useAggregates({ aggregates: AGGREGATES, includeRowCount: true, limit: 1 });
  const row = summary.result?.data?.[0];

  const failure = error ?? summary.error;

  return (
    <PageBody>
      <PageHeader
        name="Tableau de bord macroéconomique"
        description="Les chiffres clés de la croissance du PIB sur toute la période, puis le détail des observations."
      />

      {failure && <p role="alert">Erreur de chargement : {String(failure.message ?? failure)}</p>}

      {/* Une valeur absente (chargement en cours) s'affiche en tiret cadratin. */}
      <CardGrid perRow={4}>
        <StatCard
          title="Observations"
          value={row?.row_count}
          format={{ compact: true, locale: intlLocale }}
          footerNote="Lignes du jeu de données"
        />
        {AGGREGATES.map(({ alias }, index) => {
          const value = row?.[alias];
          return (
            <StatCard
              key={alias}
              title={STATS[index].title}
              // formatValue ne traite pas les valeurs vides, et rend `null` pour une colonne
              // sans `displayFormat` : la carte retombe alors sur la valeur brute.
              value={value == null ? value : (formatValue(value, field, intlLocale) ?? value)}
              footerNote={field?.label ?? MEASURE}
            />
          );
        })}
      </CardGrid>

      {loading ? (
        <p>Chargement des données…</p>
      ) : (
        <Table
          title="Observations"
          data={data}
          columnsMetadata={columnsMetadata}
          locale={locale}
          labels={dictionary?.table}
        />
      )}
    </PageBody>
  );
};

export default PageSummary;
