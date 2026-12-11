/**
 * Carte d'indicateur
 *
 * `value` reste un nombre brut : c'est `format` qui décide de sa présentation
 * (devise, pourcentage, notation compacte, unité). `badge` affiche l'évolution
 * et `direction` en choisit la couleur et la flèche.
 *
 * @item stat-card
 * @item utils-locale
 */

// Importation des modules
import StatCard from '@/components/ui/StatCard/StatCard';
import { TrendArrowIcon } from '@/components/icons';
import { intlLocaleFor } from '@/utils/locale/formats';

const StatCardBasic = ({ locale } = {}) => {
  // Nombres dans les conventions de la langue : séparateurs, devise, pourcent.
  const intlLocale = intlLocaleFor(locale);

  return (
    <StatCard
      title="Chiffre d'affaires"
      value={1250000}
      format={{ style: 'currency', currency: 'EUR', compact: true, maxDecimals: 2, locale: intlLocale }}
      badge={{ value: '+12,5 %', direction: 'up' }}
      footerTitle={<>En hausse ce mois-ci <TrendArrowIcon direction="up" /></>}
      footerNote="vs. 1,11 M€ le mois dernier"
    />
  );
};

export default StatCardBasic;
