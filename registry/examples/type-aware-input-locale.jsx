'use client';

/**
 * Date au format américain
 *
 * `dateMask` est le masque affiché, `dateOrder` la façon de lire la saisie, et
 * `intlLocale` fournit les noms de mois et de jours du calendrier. `firstDayOfWeek={0}`
 * commence la semaine le dimanche, et `labels` traduit les textes du composant.
 *
 * @item type-aware-input
 */

// Importation des modules
import { useState } from 'react';
import TypeAwareInput from '@/components/filter/TypeAwareInput/TypeAwareInput';

// Libellés du composant, écrits pour cette démonstration. Les clés absentes gardent leur
// défaut anglais.
const LABELS = {
  rangePending: ' → …',
  dateFormat: 'Use {mask}',
  validDate: 'Valid date',
  validRange: 'Valid range',
  openCalendar: 'Open the calendar',
  calendar: 'Calendar',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  month: 'Month',
  year: 'Year',
};

const TypeAwareInputLocale = () => {
  const [day, setDay] = useState('');

  return (
    <TypeAwareInput
      inputType="date"
      validate
      value={day}
      onChange={setDay}
      intlLocale="en-US"
      dateMask="MM/DD/YYYY"
      dateOrder="MDY"
      firstDayOfWeek={0}
      labels={LABELS}
    />
  );
};

export default TypeAwareInputLocale;
