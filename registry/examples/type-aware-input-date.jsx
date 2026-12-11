'use client';

/**
 * Saisie de date et de plage de dates
 *
 * `inputType` choisit le clavier de saisie et la validation ; en `date`,
 * `dateMode` bascule entre une date unique et une plage. `validate` colore le
 * champ selon l'état de la saisie.
 *
 * @item type-aware-input
 * @item utils-locale
 */

// Importation des modules
import { useState } from 'react';
import TypeAwareInput from '@/components/filter/TypeAwareInput/TypeAwareInput';
import { formatsFor } from '@/utils/locale/formats';

const TypeAwareInputDate = ({ locale, dictionary } = {}) => {
  // Conventions de date de la langue : masque, ordre de lecture, premier jour de semaine.
  const { intlLocale, dateMask, dateOrder, firstDayOfWeek } = formatsFor(locale);

  const [day, setDay] = useState('');
  const [range, setRange] = useState('');

  return (
    <>
      <TypeAwareInput
        inputType="date"
        dateMode="single"
        validate
        value={day}
        onChange={setDay}
        labels={{ ...dictionary?.calendar, ...dictionary?.typeAwareInput }}
        intlLocale={intlLocale}
        dateMask={dateMask}
        dateOrder={dateOrder}
        firstDayOfWeek={firstDayOfWeek}
      />
      <TypeAwareInput
        inputType="date"
        dateMode="range"
        validate
        value={range}
        onChange={setRange}
        labels={{ ...dictionary?.calendar, ...dictionary?.typeAwareInput }}
        intlLocale={intlLocale}
        dateMask={dateMask}
        dateOrder={dateOrder}
        firstDayOfWeek={firstDayOfWeek}
      />
    </>
  );
};

export default TypeAwareInputDate;
