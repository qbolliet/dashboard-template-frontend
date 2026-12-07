'use client';

/**
 * Calendrier affiché dans la page
 *
 * `CalendarMonth` dessine un mois sans champ de saisie ni popover. Le parent détient le
 * mois affiché et la date choisie. `minDate` et `maxDate` rendent les autres jours inertes.
 *
 * @item calendar-month
 */

// Importation des modules
import { useState } from 'react';
import CalendarMonth from '@/components/filter/CalendarMonth/CalendarMonth';

// Bornes de la démonstration : mars à juin 2026.
const MIN_DATE = new Date(2026, 2, 1);
const MAX_DATE = new Date(2026, 5, 30);

const CalendarMonthBasic = () => {
  const [year, setYear] = useState(2026);
  // Les mois sont comptés à partir de 0 : 3 désigne avril.
  const [month, setMonth] = useState(3);
  const [selected, setSelected] = useState(new Date(2026, 3, 15));

  return (
    <>
      <CalendarMonth
        year={year}
        month={month}
        onYearChange={setYear}
        onMonthChange={setMonth}
        selected={selected}
        onSelect={setSelected}
        minDate={MIN_DATE}
        maxDate={MAX_DATE}
      />
      <p>Date choisie : {selected.toLocaleDateString('fr-FR')}</p>
    </>
  );
};

export default CalendarMonthBasic;
