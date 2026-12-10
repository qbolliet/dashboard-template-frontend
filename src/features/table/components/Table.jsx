'use client';

// =================================================================
// TABLE — tableau de données interactif (racine de la feature table)
// =================================================================
// Seule frontière 'use client' de la feature : orchestre l'état (via
// useDataTableState), dérive les colonnes des métadonnées API, assemble la
// toolbar mutualisée et rend le <table> (cellules inline via formatCell). Tous
// les sous-composants sont de la présentation pure ; la révélation de la toolbar
// et de la croix de suppression est en CSS pur (aucun état React de visibilité).

// Importation des modules
import HoverToolbar from '@/components/toolbar/HoverToolbar/HoverToolbar';
import { ResetIcon, DownloadIcon, CopyIcon } from '@/components/icons';
import { isNumericFamily } from '@/features/filter/utils/filterTypes';
import useDataTableState from '@/features/table/hooks/useDataTableState';
import { formatCell, isNumericCol } from '@/features/table/utils/formatCell';
import { toCsv, downloadBlob } from '@/features/table/utils/exporters';
import { buildExportRequest, requestExport, ExportError } from '@/features/table/utils/exportRequest';
import useAriaAnnounce from '@/hooks/accessibility/useAriaAnnounce';
import { TRANSPORT_NAME } from '@/lib/api/client';
import { copyToClipboard } from '@/utils/clipboard/copyToClipboard';
import {
  buildQueryVariables, snippetFetch, snippetPython, snippetCurl, snippetExport,
} from '@/features/table/utils/querySnippets';
import TableHeaderCell from './TableHeaderCell/TableHeaderCell';
import TableChipRow from './TableChipRow/TableChipRow';
import TableFooter from './TableFooter/TableFooter';
import TableSnippetReveal from './TableSnippetReveal/TableSnippetReveal';
import { mergeLabels } from '@/utils/i18n/mergeLabels';
import { interpolate } from '@/utils/i18n/interpolate';
import { pluralize } from '@/utils/i18n/pluralize';
import { DEFAULT_LOCALE } from '@/i18n/config';
import { intlLocaleFor } from '@/i18n/formats';
import './Table.scss';

// =================================================================
// LIBELLÉS — défauts français, surchargeables par la prop `labels`
// =================================================================
// Un SEUL objet plat pour toute la feature, redistribué aux sous-composants par ce
// fichier : ils sont de la présentation pure et ne sont jamais montés ailleurs qu'ici.
// Les clés sont celles de l'espace de noms `table` du dictionnaire.
const DEFAULT_LABELS = {
  actions: 'Actions du tableau',
  resetCaption: 'RESET',
  reset: 'Réinitialiser',
  resetTitle: 'Réinitialiser filtres, tri et colonnes supprimées',
  exportCsv: 'Exporter en .csv (filtres + tri appliqués)',
  exportParquet: 'Exporter en .parquet (filtres + tri appliqués)',
  copyFetch: 'Copier la requête fetch (JavaScript)',
  copyPython: 'Copier la requête Python (requests)',
  copyCurl: 'Copier la commande cURL',
  copyExport: 'Copier la commande d’export complet (.parquet, cURL)',
  exportStarted: 'Export en cours…',
  exportDone: 'Export terminé : {filename}',
  exportTooLarge: 'Le jeu de données est trop volumineux pour être exporté en entier : filtrez-le pour réduire le nombre de lignes.',
  exportRateLimited: 'Trop d’exports simultanés : réessayez dans {seconds} s.',
  exportRateLimitedNoDelay: 'Trop d’exports simultanés : réessayez dans un instant.',
  exportRejected: 'Export refusé : {detail}',
  exportFailed: 'L’export a échoué (erreur {status}).',
  exportNetworkError: 'L’export a échoué : l’API est injoignable.',
  filtersLabel: 'Filtres',
  removeFilter: 'Retirer le filtre {label}',
  removeSort: 'Retirer le tri',
  hiddenColumn: 'colonne masquée',
  restore: 'Restaurer',
  restoreColumn: 'Restaurer la colonne {label}',
  clearAll: 'Tout effacer',
  filterValues: 'Filtrer les valeurs…',
  clearSearch: 'Effacer la recherche',
  selectAll: 'Tout',
  selectNone: 'Aucun',
  noValue: 'Aucune valeur',
  emptyRows: 'Aucune ligne ne correspond aux filtres.',
  loadError: 'Erreur de chargement',
  sortBy: 'Trier par {label}',
  sortAsc: '{label} — croissant · cliquer pour décroissant',
  sortDesc: '{label} — décroissant · cliquer pour désactiver',
  removeColumn: 'Supprimer la colonne « {label} »',
  removeColumnAria: 'Supprimer la colonne {label}',
  filterColumn: 'Filtrer {label}',
  filterByValues: 'Filtrer par valeurs',
  copied: '{lang} · copié',
  rowCount: { one: '{count} ligne', other: '{count} lignes' },
  rowCountFiltered: { one: '{shown} / {count} ligne', other: '{shown} / {count} lignes' },
  columnCount: { one: '{count} colonne', other: '{count} colonnes' },
  valueCount: { one: '{count} valeur', other: '{count} valeurs' },
};

/**
 * @typedef {object} ColumnDef
 * @property {string} key - Column key in `data`.
 * @property {string} [label] - Header label (defaults to `key`, or the API label).
 * @property {'number'} [type] - Right-aligned, tabular-mono (derived from typeFamily
 *   when `columnsMetadata` is provided).
 * @property {function(*, Object): (JSX.Element|import('../../utils/formatCell').FormatSpec)} [format]
 * @property {function(*, Object): JSX.Element} [render] - Custom render (badge, link…),
 *   takes precedence over `format`.
 * @property {boolean} [mono] - Monospace cell.
 * @property {boolean} [strong] - Emphasized cell (primary text, medium weight).
 */

// Mapping des libellés de langue pour le panneau de révélation de code.
const REVEAL_LANG = { js: 'javascript', py: 'python', curl: 'bash', export: 'bash' };
// Fabriques de snippets par type de copie.
const SNIPPET_BUILDERS = { js: snippetFetch, py: snippetPython, curl: snippetCurl, export: snippetExport };

/**
 * Interactive data table: per-column sort, distinct-value filters, column
 * removal, hover toolbar (reset / CSV / Parquet exports / query snippets), and
 * an optional `<MultiCriterionMenu>` default filter. Backed by the API (remote mode),
 * CSV and Parquet export the whole filtered dataset through `/api/export`; otherwise
 * CSV exports the loaded rows client-side.
 *
 * @param {object} props
 * @param {Array<Object>} props.data - Rows in long format (key → value). Direct
 *   output of getFactTableWithMetadata (format: OBJECTS) — no reshaping needed.
 * @param {Array<ColumnDef>} [props.columns] - Column schema. Optional if
 *   `columnsMetadata` is provided; otherwise required. When both are given,
 *   `columns` fixes the order and overrides (by `key`) the derived columns.
 * @param {Array<{name: string, label: string, typeFamily: string, isCategorical: boolean,
 *   isPrimaryKey: boolean, unit: ?string, displayFormat: ?string, labelFields: string[]}>}
 *   [props.columnsMetadata] - API metadata (`fields` of getFactTableWithMetadata, or
 *   getCatalogSchema); auto-derives key/label/type of the columns, and formats numeric
 *   cells with their `displayFormat` and `unit` (without `displayFormat`, the localized
 *   number as before).
 * @param {boolean} [props.codeLabels=false] - Shows a code column that has `labelFields`
 *   as « code — libellé », reading the first label column present in `data`. That label
 *   column is then folded into the code column and no longer displayed on its own.
 *   Sort, filters and exports keep the raw code.
 * @param {string} [props.title] - Table header title.
 * @param {{apiBase?: string, operation?: string, catalog?: string, schema?: string,
 *   limit?: number, structuredFilters?: Object}} [props.queryHint] - GraphQL snippet
 *   parameters. `structuredFilters` (a FilterNode, e.g. the dashboard menu filter) is
 *   ANDed with the column filters in the copied requests; `catalog` / `schema` also
 *   scope the column value lists in remote mode.
 * @param {*} [props.defaultFilter] - `<MultiCriterionMenu>` output, raw tree node,
 *   or criteria array (implicit AND). Materialized into modifiable, clearable
 *   per-column filters.
 * @param {boolean} [props.enableSort=true] - Sort on header-label click.
 * @param {boolean} [props.enableFilter=true] - Per-value filter (funnel + popover).
 * @param {boolean} [props.enableColumnRemoval=true] - Hover-revealed removal cross.
 * @param {Object<string, ?Array>} [props.columnFilters] - Controlled per-column value
 *   selections, used with `onColumnFiltersChange`.
 * @param {function(Object<string, ?Array>): void} [props.onColumnFiltersChange] - Remote
 *   mode, for a table backed by the API: the caller owns the column selections and
 *   sends them to the API (`columnCriteria` → `structuredFilters`); `data` is shown as
 *   received, and the funnel lists the column's values through getSelectOptions
 *   (include list: nothing ticked = no filter). `defaultFilter` is then ignored.
 * @param {function(?{key: string, dir: 'asc'|'desc'}): void} [props.onSortChange] - Remote
 *   mode: receives every sort change, for the caller to send to the API (`sort`). The
 *   rows are then shown in the order received, sorted over the whole filtered dataset;
 *   without it a remote table sorts the loaded page only.
 * @param {Array<import('@/components/toolbar/HoverToolbar/HoverToolbar').ToolSpec>} [props.extraTools]
 *   - Extra operations injected at the head of the toolbar (dedicated group).
 * @param {function(Array<Object>, ColumnDef[]): void} [props.onExportParquet] - Custom
 *   Parquet export (server route / server action) for a table fed by static `data`.
 *   Ignored in remote mode backed by the API, where both exports go through
 *   `/api/export` (whole filtered dataset). Without the API and without this prop,
 *   the Parquet button is hidden.
 * @param {string} [props.className]
 * @param {Object} [props.style]
 * @param {string} [props.className] - Additional class(es) on the root section.
 * @param {Object} [props.style] - Additional inline styles on the root section.
 * @param {string} [props.locale] - Site locale code, driving number formatting and the
 *   collation used to sort text columns.
 * @param {Object} [props.labels] - Wording overrides, merged over the French defaults.
 *   Redistributed to every sub-component; a partial object is fine.
 * @returns {JSX.Element}
 */
const Table = ({
  data,
  columns,
  columnsMetadata,
  codeLabels = false,
  title,
  queryHint = {},
  defaultFilter = null,
  enableSort = true,
  enableFilter = true,
  enableColumnRemoval = true,
  columnFilters,
  onColumnFiltersChange,
  onSortChange,
  extraTools = [],
  onExportParquet,
  className,
  style,
  locale = DEFAULT_LOCALE,
  labels: labelOverrides,
}) => {
  const labels = mergeLabels(DEFAULT_LABELS, labelOverrides);
  const intlLocale = intlLocaleFor(locale);
  // ── Dérivation des colonnes ──
  // Métadonnées API → ColumnDef (type numérique si famille INTEGER/NUMBER ET non
  // catégoriel : un code numérique catégoriel reste aligné comme du texte). La prop `columns`, si fournie, fixe l'ordre et surcharge par clé.
  const derived = (columnsMetadata || []).map((m) => ({
    key: m.name,
    label: m.label || m.name,
    type: (isNumericFamily(m.typeFamily) && !m.isCategorical) ? 'number' : undefined,
    // Famille de type conservée : elle type les valeurs envoyées à l'API (columnCriteria)
    typeFamily: m.typeFamily,
    // Format d'affichage de l'API : formatCell l'applique aux colonnes numériques.
    displayFormat: m.displayFormat,
    unit: m.unit,
    // Colonne de libellés présente dans les lignes (la première des `labelFields`, triés
    // par nom) : la colonne de code l'affiche en « code — libellé » si `codeLabels`.
    labelKey: codeLabels
      ? (m.labelFields || []).find((name) => data[0] && Object.hasOwn(data[0], name))
      : undefined,
  }));
  const derivedByKey = new Map(derived.map((c) => [c.key, c]));
  const merged = columns
    ? columns.map((c) => ({ ...(derivedByKey.get(c.key) || {}), ...c }))
    : derived;
  // Une colonne de libellés repliée dans sa colonne de code ne s'affiche plus à part.
  const foldedLabels = new Set(merged.map((c) => c.labelKey).filter(Boolean));
  const resolvedColumns = merged.filter((c) => !foldedLabels.has(c.key));

  const {
    visibleColumns,
    hiddenColumns,
    uniqueValues,
    valueCounts,
    filters,
    setColumnFilter,
    sort,
    toggleSort,
    clearSort,
    removeColumn,
    restoreColumn,
    filteredRows,
    sortedRows,
    filterChips,
    sortChip,
    canReset,
    resetAll,
    copied,
    flash,
    reveal,
    setReveal,
  } = useDataTableState({
    data,
    columns: resolvedColumns,
    defaultFilter,
    enableSort,
    enableFilter,
    enableColumnRemoval,
    columnFilters,
    onColumnFiltersChange,
    onSortChange,
    intlLocale,
  });
  const remote = typeof onColumnFiltersChange === 'function';
  const announce = useAriaAnnounce();
  // Adossée à l'API : mode distant et transport GraphQL réel (ou endpoint explicite).
  // Avec les fixtures en mémoire, aucun /api/export n'existe à joindre.
  const apiBacked = remote && (TRANSPORT_NAME === 'graphql' || !!queryHint.apiBase);

  // Slug de nom de fichier pour les exports (« Titre du tableau » → titre_du_tableau).
  const slug = (title || 'table').toLowerCase().replace(/\s+/g, '_');

  // ── Handlers d'export ──
  // Export complet via l'API : colonnes visibles, FilterNode courant (menu + filtres de
  // colonne), tri courant. Les erreurs HTTP sont annoncées, jamais levées vers React.
  const exportThroughApi = async (format) => {
    const vars = buildQueryVariables(filters, sort, resolvedColumns, queryHint);
    const request = buildExportRequest(vars, queryHint, format, visibleColumns.map((c) => c.key));
    announce(labels.exportStarted);
    try {
      const { blob, filename } = await requestExport(request, labels, slug, format);
      downloadBlob(blob, filename);
      announce(interpolate(labels.exportDone, { filename }));
      flash(format);
    } catch (err) {
      if (!(err instanceof ExportError)) throw err;
      announce(err.message, 'assertive');
    }
  };
  const onCsv = () => {
    if (apiBacked) return exportThroughApi('csv');
    downloadBlob(toCsv(sortedRows, visibleColumns), `${slug}.csv`, 'text/csv;charset=utf-8');
    flash('csv');
  };
  const onParquet = () => {
    if (apiBacked) return exportThroughApi('parquet');
    onExportParquet(sortedRows, visibleColumns);
    flash('parquet');
  };
  // Pas d'export Parquet sans API ni callback dédié : un export JSON renommé n'en serait pas un.
  const canExportParquet = apiBacked || typeof onExportParquet === 'function';

  // ── Handler de copie (snippet GraphQL réel) ──
  const onCopy = (kind) => {
    // On passe les colonnes RÉSOLUES complètes (pas visibleColumns) : un filtre
    // actif sur une colonne ensuite masquée reste présent dans le snippet.
    const vars = buildQueryVariables(filters, sort, resolvedColumns, queryHint);
    const code = SNIPPET_BUILDERS[kind](vars, queryHint);
    copyToClipboard(code);
    setReveal({ lang: REVEAL_LANG[kind], code, kind });
    flash(kind);
    // Le panneau de révélation s'efface après 6 s (timer dans un handler, pas un effect).
    setTimeout(() => setReveal((r) => (r && r.kind === kind ? null : r)), 6000);
  };

  // ── Toolbar : groupes libres + reset + exports + copies ──
  const showReset = enableFilter || enableSort || enableColumnRemoval;
  const toolbarGroups = [
    extraTools,
    showReset
      ? [{
          id: 'reset',
          icon: <ResetIcon />,
          caption: labels.resetCaption,
          disabled: !canReset,
          onClick: resetAll,
          label: labels.resetTitle,
        }]
      : [],
    [
      { id: 'csv', icon: <DownloadIcon />, caption: 'CSV', done: copied === 'csv', onClick: onCsv, label: labels.exportCsv },
      ...(canExportParquet
        ? [{ id: 'parquet', icon: <DownloadIcon />, caption: 'PARQUET', done: copied === 'parquet', onClick: onParquet, label: labels.exportParquet }]
        : []),
    ],
    [
      { id: 'js', icon: <CopyIcon />, caption: 'JS', done: copied === 'js', onClick: () => onCopy('js'), label: labels.copyFetch },
      { id: 'py', icon: <CopyIcon />, caption: 'PY', done: copied === 'py', onClick: () => onCopy('py'), label: labels.copyPython },
      { id: 'curl', icon: <CopyIcon />, caption: 'cURL', done: copied === 'curl', onClick: () => onCopy('curl'), label: labels.copyCurl },
      { id: 'export', icon: <CopyIcon />, caption: 'EXPORT', done: copied === 'export', onClick: () => onCopy('export'), label: labels.copyExport },
    ],
  ];

  // ── Indice SQL du pied (nom de table lisible = opération GraphQL) ──
  const operation = queryHint.operation || 'getFactTableWithMetadata';
  const where = filterChips.length ? '  WHERE …' : '';
  const order = sort ? `  ORDER BY ${sort.key} ${sort.dir.toUpperCase()}` : '';
  const sqlHint = `SELECT * FROM ${operation}${where}${order}`;

  // Méta d'en-tête : « n lignes » ou « n / total lignes » quand un filtre réduit l'ensemble.
  // L'accord suit le total dans les deux cas ; `count` est redonné formaté, après avoir
  // servi (en nombre) au choix de la forme plurielle.
  const formatCount = new Intl.NumberFormat(intlLocale);
  const total = { count: formatCount.format(data.length) };
  const meta = filteredRows.length === data.length
    ? pluralize(labels.rowCount, data.length, intlLocale, total)
    : pluralize(labels.rowCountFiltered, data.length, intlLocale, {
        ...total, shown: formatCount.format(filteredRows.length),
      });

  const showChipRow = (enableFilter && filterChips.length > 0)
    || (enableSort && !!sort)
    || (enableColumnRemoval && hiddenColumns.length > 0);

  return (
    <section
      className={`data-table hover-toolbar-host${className ? ` ${className}` : ''}`}
      aria-label={title}
      style={style}
    >
      <header className="data-table-header">
        {title && <h3 className="data-table-title">{title}</h3>}
        <p className="data-table-meta">{meta}</p>
      </header>

      <HoverToolbar groups={toolbarGroups} label={labels.actions} />

      {showChipRow && (
        <TableChipRow
          filterChips={filterChips}
          sortChip={sortChip}
          hiddenColumns={hiddenColumns}
          canReset={canReset}
          onClearFilter={(key) => setColumnFilter(key, null)}
          onClearSort={clearSort}
          onRestoreColumn={restoreColumn}
          onResetAll={resetAll}
          labels={labels}
        />
      )}

      <article className="data-table-scroll">
        <table className="data-table-grid">
          <thead>
            <tr>
              {visibleColumns.map((c, i) => (
                <TableHeaderCell
                  key={c.key}
                  col={c}
                  isNumeric={isNumericCol(c)}
                  isLast={i === visibleColumns.length - 1}
                  sortDir={sort && sort.key === c.key ? sort.dir : null}
                  onSort={() => toggleSort(c.key)}
                  filter={filters[c.key]}
                  onFilterChange={(v) => setColumnFilter(c.key, v)}
                  uniqueValues={uniqueValues[c.key]}
                  valueCounts={valueCounts[c.key]}
                  enableSort={enableSort}
                  enableFilter={enableFilter}
                  enableColumnRemoval={enableColumnRemoval && visibleColumns.length > 1}
                  onRemove={() => removeColumn(c.key)}
                  remote={remote
                    ? { fieldName: c.key, catalog: queryHint.catalog, schema: queryHint.schema }
                    : null}
                  intlLocale={intlLocale}
                  labels={labels}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.length === 0 && (
              <tr>
                <td colSpan={visibleColumns.length} className="data-table-empty">
                  {labels.emptyRows}
                  {canReset && (
                    <button type="button" onClick={resetAll}>{labels.reset}</button>
                  )}
                </td>
              </tr>
            )}
            {sortedRows.map((r, i) => (
              <tr key={r.id ?? i}>
                {visibleColumns.map((c) => {
                  const v = r[c.key];
                  const isNum = isNumericCol(c);
                  // Classes de cellule : alignement numérique, mono, mise en avant.
                  const cls = [
                    'data-table-td',
                    isNum && 'data-table-td--num',
                    c.mono && 'data-table-td--mono',
                    c.strong && 'data-table-td--strong',
                  ].filter(Boolean).join(' ');
                  return (
                    <td key={c.key} className={cls} title={String(v ?? '')}>
                      {formatCell(v, c, r, intlLocale)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </article>

      <TableFooter
        sqlHint={sqlHint}
        rowCount={sortedRows.length}
        columnCount={visibleColumns.length}
        locale={locale}
        labels={labels} />

      {reveal && <TableSnippetReveal reveal={reveal} label={labels.copied} />}
    </section>
  );
};

export default Table;
