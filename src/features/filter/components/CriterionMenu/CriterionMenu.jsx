'use client';

import { useId, useState } from 'react';
import SelectMenu from '@/components/filter/SelectMenu/SelectMenu';
import { defaultValue, isComplete, resolveOperations, toSelectValue } from '@/features/filter/utils/filterTypes';
import CriterionCard from './CriterionCard/CriterionCard';
import CriterionRow from './CriterionRow/CriterionRow';
import ValueField from './ValueField/ValueField';
import { mergeLabels } from '@/utils/i18n/mergeLabels';

// Défauts français, surchargeables par la prop `labels` (cf. src/utils/i18n/mergeLabels.js).
const DEFAULT_LABELS = {
  variable: 'Variable',
  variableHint: 'Variable — champ à filtrer',
  variablePlaceholder: 'Sélectionner une variable…',
  operation: 'Opération',
  operationHint: 'Opération — comparateur appliqué',
  operationPlaceholder: 'Opération…',
  value: 'Valeur',
  valueHint: 'Valeur — valeur(s) comparée(s)',
  valuesPlaceholder: 'Sélectionner des valeurs…',
  valuePlaceholder: 'Sélectionner une valeur…',
  addCriterion: 'Ajouter un critère',
  removeCriterion: 'Supprimer le critère',
  openBracket: 'Crochet ouvrant',
  closeBracket: 'Crochet fermant',
  and: 'ET',
  or: 'OU',
  valid: 'Valide',
  invalid: 'Non valide',
  chooseVariableFirst: "Choisir d'abord une variable",
};

/**
 * Controlled criterion card: three rows (variable, operation, value) whose type family
 * drives the value field. State lives entirely in the parent through `criterion` /
 * `onChange`; this component only derives display data and patches. Categorical options
 * and numeric/date bounds are loaded by the primitives themselves via `fieldName`
 * (their internal mock/GraphQL hooks) — no data-loading prop here.
 *
 * @param {Object} criterion - Controlled criterion state: `{ variable, operation, value,
 *   typeFamily, isCategorical, bracketLeft, bracketRight }`. `typeFamily` and
 *   `isCategorical` may be omitted: once the variable's metadata are known, every
 *   emitted criterion carries those of the column.
 * @param {Function} onChange - Called as `(next, meta)`. Receives the updated
 *   criterion. The optional meta forwards the emission intent: absent for structural
 *   changes (variable/operation/bracket → immediate), `{ debounce }` for value edits.
 * @param {function(): void} [onCommit] - Value input blur signal, forwarded upstream so a
 *   debounced parent can flush its pending emission.
 * @param {function(): void} [onRemove] - Removes the criterion; its presence renders
 *   the removal button.
 * @param {Object[]} variables - Variable metadata list (from useVariableMetadata →
 *   metadataToVariables), each `{ value, label, typeFamily, isCategorical,
 *   filterOperations }`. `filterOperations` is the set the API
 *   accepts on the column; the offered operations are its subset the value field can edit.
 * @param {boolean} [variablesLoading] - The variable list is being loaded (e.g. `loading`
 *   of useVariableMetadata): the variable menu shows its loading state instead of an
 *   empty list.
 * @param {(Error|boolean)} [variablesError] - The variable list could not be loaded (e.g.
 *   `error` of useVariableMetadata): the variable menu shows its error message.
 * @param {Object<string, string>} [operationLabels] - Operation labels keyed by
 *   `FilterOperation` enum value (config/filter/operations.json, flattened by
 *   resolveOperationLabels). A missing label falls back to DEFAULT_OPERATION_LABELS
 *   (filterTypes.js).
 * @param {string} [catalog] - API catalog forwarded to the value primitives.
 * @param {?Object} [valuesScope] - Scope of the values offered by the card (`FilterNode`):
 *   the filter the other criteria impose on it (see filterEngine.scopeWithout). It
 *   restricts the options of a categorical menu (a selected value outside it stays
 *   selected) and bounds the slider track of a numeric/date field (never its validation).
 *   Undefined (default) = whole column, as a standalone CriterionMenu. Set by
 *   MultiCriterionMenu (`dependentValues`); it then also holds the menu's latent filter
 *   (`baseFilter`), joined with its connector to the other criteria — or alone with
 *   `dependentValues={false}`.
 * @param {boolean} [parentheses] - Enables the grouping brackets.
 * @param {boolean} [footer] - Renders the validity footer (with `validate`).
 * @param {boolean} [validate] - Enables validation (accent color + inline feedback).
 * @param {boolean} [showLabels] - Shows the row labels instead of tooltips.
 * @param {boolean} [lockedVariable] - Disables the variable select.
 * @param {boolean} [lockedOperation] - Disables the operation select.
 * @param {boolean} [showOperation] - Renders the operation row.
 * @param {boolean} [showSlider] - Numeric/date value field: render the slider bar.
 * @param {string} [className] - Additional class(es) merged on the card root.
 * @param {Object} [style] - Additional inline styles merged on the card root.
 * @param {string}   [intlLocale] - Full Intl tag, driving number and date formatting.
 * @param {string}   [dateMask] - Human-readable date mask shown as a placeholder.
 * @param {string}   [dateOrder] - Permutation of 'D', 'M' and 'Y' telling how to read
 *   a typed date. The mask is its display, this is its meaning.
 * @param {number}   [firstDayOfWeek] - 0 for Sunday, 1 for Monday.
 * @param {Object}   [labels] - Wording overrides, merged over the French defaults. The
 *   object is also forwarded to the inner controls: it may carry the keys of SelectMenu
 *   (variable, operation and value menus), ConstraintField, TypeAwareInput and
 *   CalendarMonth, all in the same flat object.
 * @returns {JSX.Element}
 */
const CriterionMenu = ({
  criterion,
  onChange,
  onCommit,
  onRemove,
  variables,
  variablesLoading = false,
  variablesError = null,
  operationLabels,
  catalog,
  valuesScope,
  parentheses = false,
  footer = false,
  validate = false,
  showLabels = false,
  lockedVariable = false,
  lockedOperation = false,
  showOperation = true,
  showSlider = false,
  className = '',
  style,
  labels: labelOverrides,
  intlLocale,
  dateMask,
  dateOrder,
  firstDayOfWeek,
}) => {
  const labels = mergeLabels(DEFAULT_LABELS, labelOverrides);
  // Libellés transmis aux contrôles internes. mergeLabels écarte les clés inconnues de ce
  // composant : on repart de l'objet de l'appelant pour que celles des primitives
  // (SelectMenu, ConstraintField, TypeAwareInput, CalendarMonth) leur parviennent.
  const controlLabels = { ...labelOverrides, ...labels };
  // Méta de la variable sélectionnée → source de la famille de type courante et des
  // opérations acceptées par l'API (catalogue autoritaire)
  const varMeta = variables.find((v) => v.value === criterion.variable) ?? null;
  const typeFamily = varMeta?.typeFamily ?? null;
  const isCategorical = varMeta?.isCategorical ?? false;
  const ops = resolveOperations(varMeta, operationLabels);
  // Métadonnées déjà connues de la variable (metadataToVariables) : le menu de valeurs et
  // le slider n'ont pas à redemander le schéma. Absentes (variables sans ces clés),
  // `undefined` les laisse le lire eux-mêmes.
  const knownGrouped = varMeta && 'parentName' in varMeta ? !!varMeta.parentName : undefined;
  const knownDisplayFormat = varMeta && 'displayFormat' in varMeta ? varMeta.displayFormat : undefined;

  // Verdict de VALEUR remonté par le champ (ConstraintField). null = pas de verdict de
  // champ (types sans validation croisée) → repli sur isComplete. Réinitialisé à chaque
  // changement de variable/opération (le champ ré-émettra à la prochaine saisie).
  const [fieldVerdict, setFieldVerdict] = useState(null);

  // Raccourci de mise à jour partielle du critère contrôlé. `meta` (optionnel) transporte
  // l'intention d'émission jusqu'au parent : absent = structurel/immédiat, { debounce }
  // = édition de valeur amortie.
  // Le type de la colonne fait autorité, comme pour les opérations : dès que ses
  // métadonnées sont connues, chaque émission porte le typeFamily / isCategorical que la
  // carte affiche, même si le parent a passé un critère sans type (carte figée initialisée
  // par sa seule variable) ou avec un type périmé. Sans quoi filterEngine, qui convertit
  // la valeur d'après `typeFamily`, traiterait un nombre ou une date comme du texte. Les
  // métadonnées absentes (pas encore chargées), le type du parent est conservé.
  // `partial` passe en dernier : un changement de variable impose le type de la nouvelle.
  const patch = (partial, meta) => onChange({
    ...criterion,
    ...(varMeta && { typeFamily, isCategorical }),
    ...partial,
  }, meta);

  // Changement de variable : reset opération et valeur selon le nouveau type
  const onVariable = (id) => {
    const meta = variables.find((v) => v.value === id) ?? null;
    const t = meta?.typeFamily ?? null;
    const cat = meta?.isCategorical ?? false;
    const newOps = resolveOperations(meta, operationLabels);
    const op = newOps[0]?.value ?? null;
    setFieldVerdict(null);
    patch({ variable: id, typeFamily: t, isCategorical: cat, operation: op, value: defaultValue(t, cat, op) });
  };

  // Changement d'opération : reset de la seule valeur
  const onOperation = (op) => {
    setFieldVerdict(null);
    patch({ operation: op, value: defaultValue(typeFamily, isCategorical, op) });
  };

  // Toggle d'un crochet (gauche/droite)
  const onToggleBracket = (side) =>
    patch(side === 'left'
      ? { bracketLeft: !criterion.bracketLeft }
      : { bracketRight: !criterion.bracketRight });

  // Validité de la carte : verdict du champ s'il existe, sinon complétude « rempli ».
  const complete = isComplete({
    operation: criterion.operation,
    value: criterion.value,
    typeFamily,
    isCategorical,
  });
  const valid = fieldVerdict != null ? fieldVerdict : complete;

  // État d'accent sémantique : neutre hors validation, sinon selon la validité.
  // Le mapping couleur vit dans CriterionCard.scss (pas de couleur côté JS).
  const state = !validate ? 'neutral' : valid ? 'valid' : 'invalid';

  // Adaptateurs id → format SelectMenu (les ids restent la donnée métier)
  const variableSelVal = toSelectValue(criterion.variable, variables);
  const operationSelVal = toSelectValue(criterion.operation, ops);

  // Ids stables liant les <label htmlFor> des lignes aux combobox des selects. Sans
  // libellés visibles (showLabels à false), aucun <label> n'est rendu : chaque select reçoit
  // alors le libellé de sa ligne en aria-label, faute de quoi l'id seul le laisserait sans
  // nom accessible.
  const uid = useId();
  const variableId = `${uid}-variable`;
  const operationId = `${uid}-operation`;

  return (
    <CriterionCard
      labels={labels}
      state={state}
      valid={valid}
      footer={footer && validate}
      parentheses={parentheses}
      bracketLeft={!!criterion.bracketLeft}
      bracketRight={!!criterion.bracketRight}
      onToggleBracket={onToggleBracket}
      onRemove={onRemove}
      className={className}
      style={style}>

      <CriterionRow label={labels.variable} step={1} showLabel={showLabels}
        htmlFor={variableId}
        tooltipText={labels.variableHint}>
        <SelectMenu
          labels={controlLabels}
          id={variableId}
          aria-label={showLabels ? undefined : labels.variable}
          options={variables}
          loading={variablesLoading}
          error={variablesError}
          value={variableSelVal}
          disabled={lockedVariable}
          validate={validate}
          placeholder={labels.variablePlaceholder}
          onChange={(items) => onVariable(items[0]?.value ?? null)} />
      </CriterionRow>

      {showOperation && (
        <CriterionRow label={labels.operation} step={2} showLabel={showLabels}
          htmlFor={operationId}
          tooltipText={labels.operationHint}>
          <SelectMenu
            labels={controlLabels}
            id={operationId}
            aria-label={showLabels ? undefined : labels.operation}
            options={ops}
            clearable={false}
            value={operationSelVal}
            disabled={!criterion.variable || lockedOperation}
            validate={validate}
            placeholder={labels.operationPlaceholder}
            onChange={(items) => onOperation(items[0]?.value ?? null)} />
        </CriterionRow>
      )}

      <CriterionRow label={labels.value} step={showOperation ? 3 : 2} showLabel={showLabels}
        tooltipText={labels.valueHint}>
        <ValueField
          labels={controlLabels}
          intlLocale={intlLocale}
          dateMask={dateMask}
          dateOrder={dateOrder}
          firstDayOfWeek={firstDayOfWeek}
          typeFamily={typeFamily}
          isCategorical={isCategorical}
          operation={criterion.operation}
          value={criterion.value}
          onChange={(v, meta) => patch({ value: v }, meta)}
          onCommit={onCommit}
          onValidityChange={setFieldVerdict}
          fieldName={criterion.variable}
          catalog={catalog}
          grouped={knownGrouped}
          displayFormat={knownDisplayFormat}
          valuesScope={valuesScope}
          validate={validate}
          showSlider={showSlider} />
      </CriterionRow>

    </CriterionCard>
  );
};

export default CriterionMenu;
