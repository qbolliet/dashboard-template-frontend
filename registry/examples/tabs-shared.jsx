'use client';

/**
 * Deux lectures d'un même jeu de données
 *
 * `shared` place une valeur dans le contexte des onglets ; chaque `<TabPanel>`
 * la reçoit par render-prop. C'est le motif « graphique ou tableau » : une
 * seule source de données, deux représentations.
 *
 * @item tabs
 * @item chart
 * @item utils-locale
 */

// Importation des modules
import { Tabs, TabList, Tab, TabPanels, TabPanel } from '@/components/ui/Tabs';
import { ChartIcon, TableIcon } from '@/components/icons';
import { Chart } from '@/features/chart';
import { intlLocaleFor } from '@/utils/locale/formats';

// Constante de module : la référence de `shared` reste ainsi stable d'un rendu
// à l'autre.
const CA_TRIM = [
  { Trimestre: 'T1 2025', CA: 1180000 },
  { Trimestre: 'T2 2025', CA: 1245000 },
  { Trimestre: 'T3 2025', CA: 1322000 },
  { Trimestre: 'T4 2025', CA: 1410000 },
];

// Montants dans les conventions de la langue de la page. Appelée dans le rendu, l'instance
// (coûteuse) est mémoïsée par le React Compiler tant que la langue ne change pas.
const currencyFormat = (locale) => new Intl.NumberFormat(intlLocaleFor(locale), {
  style: 'currency',
  currency: 'EUR',
  notation: 'compact',
  maximumFractionDigits: 2,
});

const TabsShared = ({ locale, dictionary } = {}) => {
  const amount = currencyFormat(locale);

  return (
    <Tabs defaultValue="graph" shared={{ data: CA_TRIM }}>
      <TabList label="Vues du chiffre d'affaires">
        <Tab value="graph" icon={<ChartIcon />}>Graphique</Tab>
        <Tab value="table" icon={<TableIcon />}>Tableau</Tab>
      </TabList>
      <TabPanels>
        <TabPanel value="graph">
          {({ data }) => (
            <Chart
              locale={locale}
              uiLabels={dictionary?.chart}
              data={data}
              x="Trimestre"
              y="CA"
              labels={{ y: "Chiffre d'affaires (€)" }}
              title="Évolution trimestrielle"
            />
          )}
        </TabPanel>
        <TabPanel value="table">
          {({ data }) => (
            <table>
              <caption>Chiffre d&apos;affaires trimestriel</caption>
              <thead>
                <tr><th scope="col">Trimestre</th><th scope="col">Chiffre d&apos;affaires</th></tr>
              </thead>
              <tbody>
                {data.map((row) => (
                  <tr key={row.Trimestre}>
                    <th scope="row">{row.Trimestre}</th>
                    <td>{amount.format(row.CA)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </TabPanel>
      </TabPanels>
    </Tabs>
  );
};

export default TabsShared;
