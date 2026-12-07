'use client';

/**
 * Règle métier ajoutée au contrôle de type
 *
 * Le champ ne vérifie que le type de la valeur. `forcedState` et `forcedMessage`
 * ajoutent le verdict du parent, ici un pourcentage limité à 100. Le parent ne les
 * pose que lorsque sa règle échoue.
 *
 * @item type-aware-input
 */

// Importation des modules
import { useState } from 'react';
import TypeAwareInput from '@/components/filter/TypeAwareInput/TypeAwareInput';

const TypeAwareInputRule = () => {
  const [share, setShare] = useState('120');
  // Un champ vide n'est pas une erreur : il n'y a encore rien à juger.
  const tooHigh = share !== '' && Number(share) > 100;

  return (
    <TypeAwareInput
      inputType="float"
      validate
      value={share}
      onChange={setShare}
      forcedState={tooHigh ? 'error' : undefined}
      forcedMessage={tooHigh ? 'La part ne dépasse pas 100 %' : undefined}
    />
  );
};

export default TypeAwareInputRule;
