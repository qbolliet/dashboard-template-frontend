/**
 * Bornes d'un sous-ensemble des données
 *
 * `scopeFilters` limite le calcul des bornes aux lignes qui satisfont un `FilterNode`,
 * ici celles de la France. La piste, la validation et les jours du calendrier suivent ce
 * périmètre.
 *
 * @item constraint-field
 */

// Importation des modules
import ConstraintField from '@/components/filter/ConstraintField/ConstraintField';

// Constante de module : le périmètre de la page ne change pas d'un rendu à l'autre.
const FRANCE = { children: [{ criterion: { variable: 'country', operation: 'IN', value: ['France'] } }] };

const ConstraintFieldScoped = () => (
  <ConstraintField valueType="float" rangeMode validate fieldName="gdp" scopeFilters={FRANCE} />
);

export default ConstraintFieldScoped;
