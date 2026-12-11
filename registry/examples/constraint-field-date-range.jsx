/**
 * Plage de dates avec calendrier double et curseur partagé
 *
 * `valueType="date"` combiné à `rangeMode` compose un unique calendrier double (une
 * plage « date → date », écrite selon `dateMask`) ; le slider projette les deux bornes sur
 * un axe en millisecondes (pas par défaut : un jour). `min`/`max` acceptent une date
 * écrite dans l'ordre `dateOrder`, ou un horodatage en millisecondes, qui ne dépend
 * d'aucune langue.
 *
 * @item constraint-field
 * @item utils-locale
 */

// Importation des modules
import ConstraintField from '@/components/filter/ConstraintField/ConstraintField';
import { formatsFor } from '@/utils/locale/formats';

const ConstraintFieldDateRange = ({ locale, dictionary } = {}) => {
  // Conventions de date de la langue : masque, ordre de lecture, premier jour de semaine.
  const { intlLocale, dateMask, dateOrder, firstDayOfWeek } = formatsFor(locale);

  return (
    <ConstraintField
      labels={{ ...dictionary?.calendar, ...dictionary?.typeAwareInput, ...dictionary?.constraintField }}
      intlLocale={intlLocale}
      dateMask={dateMask}
      dateOrder={dateOrder}
      firstDayOfWeek={firstDayOfWeek}
      valueType="date"
      rangeMode
      validate
      min={new Date(2024, 0, 1).getTime()}
      max={new Date(2024, 11, 31).getTime()}
    />
  );
};

export default ConstraintFieldDateRange;
