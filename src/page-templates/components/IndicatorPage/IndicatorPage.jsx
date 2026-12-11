// Importation des modules
// ATTENTION : aucun import des barils `@/features/table` ni `@/features/chart` ici.
// Ils réexportent des hooks SWR qui n'ont pas de directive 'use client' propre, que le
// compilateur RSC refuse de résoudre depuis un Server Component (piège de Next 16 : un
// Server Component ne résout pas un baril qui réexporte de tels hooks). Tout ce qui touche à ces features vit dans
// l'îlot client IndicatorExplorer.
import { requestSafe } from '@/lib/api/serverRequest';
import { GET_FACT_TABLE_WITH_METADATA } from '@/lib/api/documents';
import PageBody from '../PageBody/PageBody';
import PageHeader from '../PageHeader/PageHeader';
import IndicatorExplorer from '../IndicatorExplorer/IndicatorExplorer';

/**
 * Page template for `indicator` nodes: KPI cards, a chart and a filterable table.
 *
 * Splits the work along the freshness axis. The STRUCTURE — which columns exist, their
 * labels and types — is fetched here, on the server: it is stable metadata, so freezing
 * it in the prerendered HTML is correct and it spares the page a flash of empty filter
 * menu. The VALUES are fetched by the client island, because they depend on the user's
 * filter state and must never be frozen at build time.
 *
 * Server Component. Renders no `<main>`: the catch-all route already provides it.
 *
 * @param {Object} props - Component props.
 * @param {Object} props.node - Manifest node, with resolved absolute paths.
 * @param {string} props.locale - Current locale code, forwarded to the island so that
 *   numbers and dates follow the reader's conventions.
 * @param {string} props.defaultLocale - Site's default locale, forwarded to the island.
 * @param {Object<string, string>} [props.operationLabels] - Filter operation labels keyed
 *   by `FilterOperation` enum value, forwarded to the island.
 * @param {Object} props.labels - `pages` namespace of the dictionary.
 * @param {Object} props.dictionary - Full dictionary, forwarded to the island, which
 *   composes four features each carrying their own namespace.
 * @returns {JSX.Element} The rendered indicator page.
 */
const IndicatorPage = async ({ node, locale, defaultLocale, operationLabels, labels, dictionary }) => {
    // Un seul appel tolérant à la panne (cf. requestSafe) : une ligne de faits dont on
    // ne garde QUE `fields`, les métadonnées des colonnes du jeu (mêmes noms, même
    // ordre que `columns`). La ligne elle-même est ignorée.
    const sample = await requestSafe(GET_FACT_TABLE_WITH_METADATA, { limit: 1, offset: 0, format: 'OBJECTS' });
    const fields = sample?.getFactTableWithMetadata?.fields ?? [];

    // `null` signale explicitement l'échec du rendu serveur : l'îlot refera alors le
    // travail à partir de ses propres données plutôt que d'afficher un tableau vide.
    const columnsMetadata = fields.length ? fields : null;

    return (
        <PageBody>
            <PageHeader name={node.name} description={node.description} />
            <IndicatorExplorer
                name={node.name}
                columnsMetadata={columnsMetadata}
                locale={locale}
                defaultLocale={defaultLocale}
                operationLabels={operationLabels}
                labels={labels}
                dictionary={dictionary} />
        </PageBody>
    );
};

export default IndicatorPage;
