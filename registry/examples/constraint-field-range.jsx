/**
 * Intervalle numérique borné
 *
 * `ConstraintField` associe deux saisies et un curseur double. Il fonctionne
 * sans être contrôlé : `defaultValueLow` / `defaultValueHigh` amorcent l'état
 * interne et `onChange` n'est là que pour observer.
 *
 * @item constraint-field
 * @item utils-locale
 */

// Importation des modules
import ConstraintField from '@/components/filter/ConstraintField/ConstraintField';
import { intlLocaleFor } from '@/utils/locale/formats';

const ConstraintFieldRange = ({ locale, dictionary } = {}) => (
  <ConstraintField
    labels={{ ...dictionary?.typeAwareInput, ...dictionary?.constraintField }}
    intlLocale={intlLocaleFor(locale)}
    valueType="float"
    rangeMode
    min={0}
    max={50}
    step={0.1}
    defaultValueLow={5}
    defaultValueHigh={35}
    validate
  />
);

export default ConstraintFieldRange;
