'use client';

/**
 * Saisie d'un entier et d'un décimal
 *
 * `inputType="integer"` arrondit la valeur à la sortie du champ. `inputType="float"` la
 * fixe à `precision` décimales. `validate` affiche le verdict sous le champ.
 *
 * @item type-aware-input
 */

// Importation des modules
import { useState } from 'react';
import TypeAwareInput from '@/components/filter/TypeAwareInput/TypeAwareInput';

const TypeAwareInputNumber = () => {
  const [count, setCount] = useState('');
  const [rate, setRate] = useState('');

  return (
    <>
      <TypeAwareInput inputType="integer" validate value={count} onChange={setCount} />
      <TypeAwareInput inputType="float" precision={3} validate value={rate} onChange={setRate} />
    </>
  );
};

export default TypeAwareInputNumber;
