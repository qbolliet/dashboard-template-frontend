'use client';

/**
 * Saisie d'un entier et d'un décimal
 *
 * `inputType="integer"` arrondit la valeur à la sortie du champ. `inputType="float"` la
 * fixe à `precision` décimales. `validate` affiche le verdict sous le champ.
 *
 * @item type-aware-input
 * @item utils-locale
 */

// Importation des modules
import { useState } from 'react';
import TypeAwareInput from '@/components/filter/TypeAwareInput/TypeAwareInput';
import { intlLocaleFor } from '@/utils/locale/formats';

const TypeAwareInputNumber = ({ locale, dictionary } = {}) => {
  const [count, setCount] = useState('');
  const [rate, setRate] = useState('');

  return (
    <>
      <TypeAwareInput
        labels={dictionary?.typeAwareInput}
        intlLocale={intlLocaleFor(locale)}
        inputType="integer"
        validate
        value={count}
        onChange={setCount}
      />
      <TypeAwareInput
        labels={dictionary?.typeAwareInput}
        intlLocale={intlLocaleFor(locale)}
        inputType="float"
        precision={3}
        validate
        value={rate}
        onChange={setRate}
      />
    </>
  );
};

export default TypeAwareInputNumber;
