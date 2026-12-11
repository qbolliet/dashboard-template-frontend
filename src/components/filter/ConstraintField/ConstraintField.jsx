'use client';

import { useEffect, useId, useRef, useState } from 'react';
import TypeAwareInput from '../TypeAwareInput/TypeAwareInput';
import { DATE_RANGE_SEP, formatDate, parseDate } from '../utils/dateParse';
import { useRangeBounds } from './useRangeBounds';
import { clamp } from '@/utils/math/clamp';
import { mergeLabels } from '@/utils/i18n/mergeLabels';
import { interpolate } from '@/utils/i18n/interpolate';
import { DEFAULT_INTL_LOCALE } from '@/utils/format/constants';
import { DEFAULT_DATE_ORDER } from '../utils/dateParse';
import './ConstraintField.scss';

// Défauts anglais, surchargeables par la prop `labels` (cf. mergeLabels).
const DEFAULT_LABELS = {
  rangeLabel: 'Range',
  minLabel: 'Min',
  maxLabel: 'Max',
  dateLabel: 'Date',
  valueLabel: 'Value',
  boundsLegend: 'Bounds',
  valueLegend: 'Value',
  minValue: 'Minimum value',
  maxValue: 'Maximum value',
  startAfterEnd: 'Start after end',
  mustBeBelowMax: 'Must be ≤ max',
  mustBeAboveMin: 'Must be ≥ min',
  outOfBounds: 'Out of {range}',
};

/**
 * Typed constraint field: composes one or two {@link TypeAwareInput} controls and
 * owns the VALUE validation (bounds, `low ≤ high`, membership in `[min, max]`) on top
 * of the per-input TYPE validation. An optional slider bar mirrors the values on a
 * numeric axis (timestamps for dates).
 *
 * Responsibility split: each `TypeAwareInput` validates the TYPE of its own value;
 * `ConstraintField` re-projects valid values onto a numeric axis to validate the VALUE
 * and drive the slider. Value verdicts are pushed back to the inputs via their
 * `forcedState`/`forcedMessage` props (border tint + message).
 *
 * Layout per (valueType × rangeMode):
 * - numeric single → 1 input + 1 thumb; numeric range → 2 inputs (low/high) + 2 thumbs.
 * - date single → 1 input (single calendar); date range → 1 input (range calendar).
 *   The slider bar is added for dates only when bounds are known.
 *
 * @param {"integer"|"float"|"date"} [valueType] - Value type fed to TypeAwareInput.
 * @param {boolean}  [rangeMode]   - false = single value, true = low/high range.
 * @param {number|string} [min]    - Lower bound. For dates, a timestamp in ms, or a
 *   string written in the `dateOrder` order. Takes precedence over the API-loaded bound.
 * @param {number|string} [max]    - Upper bound (same format as `min`).
 * @param {number}   [step]        - Slider step (ms for dates).
 * @param {string}   [fieldName]   - API field name for `useRangeBounds`.
 * @param {string}   [catalog]     - API catalog for `useRangeBounds`.
 * @param {?Object}  [scopeFilters] - Scope of the bounds (`FilterNode`): the API bounds are
 *   those of this subset (e.g. the country of the page) instead of the whole column.
 *   Ignored without `fieldName`. A scope, never the filter this field contributes to: the
 *   bounds would shrink to its own selection. Bounds BOTH the track and the validation
 *   ("out of bounds" message, calendar's selectable days).
 * @param {?Object}  [trackScope] - Scope of the TRACK only (`FilterNode`): the thumbs' axis
 *   spans the values this subset still reaches, while the validation, the calendar and the
 *   step stay on the global (or `scopeFilters`) bounds — another filter never makes the
 *   value invalid. The track is widened to hold the current value (within the global
 *   bounds), and falls back to the global bounds when the scope is empty (no row), `null`
 *   (no filter) or undefined (default: no extra request). Explicit `min` / `max` win.
 *   Ignored without `fieldName`. Set by MultiCriterionMenu (`dependentValues`).
 * @param {string}   [typeFamily]  - `typeFamily` of `fieldName`, when the caller knows it.
 * @param {?string}  [displayFormat] - `displayFormat` of `fieldName`, when the caller knows
 *   it (`null` = none). With `typeFamily`, spares `useRangeBounds` a schema request.
 * @param {boolean}  [validate]    - Enable type + value validation feedback.
 * @param {string|number} [defaultValueLow]  - Initial low value (or single value).
 *   Uncontrolled: only seeds the internal state — remount via `key` to reset.
 * @param {string|number} [defaultValueHigh] - Initial high value (numeric range only).
 *   Uncontrolled, same contract as `defaultValueLow`.
 * @param {Function} [onChange]    - String payloads: `{ min, max }` for a numeric range,
 *   `{ value }` otherwise (a date range arrives as `"A → B"`).
 * @param {Function} [onValidityChange] - (valid: boolean) => void. VALUE verdict emitted
 *   alongside each onChange (filled AND consistent: type ok, low ≤ high, within bounds).
 * @param {Function} [onCommit] - Forwarded to the inputs' blur, so a debounced parent can
 *   flush any pending emission.
 * @param {boolean}  [disabled]
 * @param {boolean}  [showSlider]  - Render the slider bar when the type/bounds allow it.
 * @param {boolean}  [inputsOnTop] - Render the inputs above the track (instead of below).
 * @param {string}   [className]   - Additional class(es) merged on the root element.
 * @param {Object}   [style]       - Additional inline styles merged on the root element.
 * @param {boolean}  [disabled] - Disables the field.
 * @param {string}   [intlLocale] - Full Intl tag, driving number and date formatting.
 * @param {string}   [dateMask] - Human-readable date mask shown as a placeholder.
 * @param {string}   [dateOrder] - Permutation of 'D', 'M' and 'Y' telling how to read
 *   a typed date. The mask is its display, this is its meaning.
 * @param {number}   [firstDayOfWeek] - 0 for Sunday, 1 for Monday.
 * @param {Object}   [labels] - Wording overrides, merged over the English defaults.
 * @returns {JSX.Element}
 */
const ConstraintField = ({
  valueType = 'float',
  rangeMode = false,
  min,
  max,
  step,
  fieldName,
  catalog,
  scopeFilters,
  trackScope,
  typeFamily,
  displayFormat,
  validate = false,
  defaultValueLow,
  defaultValueHigh,
  onChange,
  onValidityChange,
  onCommit,
  disabled = false,
  showSlider = true,
  inputsOnTop = false,
  className = '',
  style,
  intlLocale = DEFAULT_INTL_LOCALE,
  dateMask = 'MM/DD/YYYY',
  dateOrder = DEFAULT_DATE_ORDER,
  firstDayOfWeek = 0,
  labels: labelOverrides,
}) => {
  const labels = mergeLabels(DEFAULT_LABELS, labelOverrides);
  const isDate = valueType === 'date';
  // En plage de dates, UN seul TypeAwareInput (calendrier double) porte « A → B »
  const isDateRange = isDate && rangeMode;
  // Deux champs distincts uniquement pour les plages numériques
  const dualInputs = rangeMode && !isDate;

  // ── Bornes : API (hook) court-circuitée par les props explicites ────────
  // Fetch désactivé sans `fieldName` (bornes min/max entièrement statiques : aucun champ
  // à interroger côté API, cf. useSelectOptions/enabled pour le même pattern).
  const api = useRangeBounds({
    fieldName, catalog, scopeFilters, typeFamily, displayFormat, enabled: !!fieldName,
  });
  // Bornes de la PISTE seule, sur `trackScope` : second appel (règle des hooks : toujours
  // appelé), désactivé sans périmètre — aucune requête de plus pour les autres appelants.
  // SWR garde la réponse précédente pendant qu'un nouveau périmètre se charge
  // (keepPreviousData) : la piste ne revient pas aux bornes globales entre deux filtres.
  const scoped = useRangeBounds({
    fieldName, catalog, scopeFilters: trackScope ?? undefined, typeFamily, displayFormat,
    enabled: !!fieldName && trackScope != null,
  });

  // Convertit une borne (nombre ou horodatage, ou date écrite dans l'ordre `dateOrder`)
  // en nombre de l'axe slider
  const boundToNum = (b) => {
    if (b == null || b === '') return NaN;
    if (typeof b === 'number') return b;
    if (isDate) { const d = parseDate(b, dateOrder); return d ? d.getTime() : NaN; }
    return Number(b);
  };
  // Résolution : prop explicite > valeur API > repli
  const resolve = (explicit, apiVal, fallback) => {
    const e = boundToNum(explicit);
    if (Number.isFinite(e)) return e;
    const a = boundToNum(apiVal);
    if (Number.isFinite(a)) return a;
    return fallback;
  };
  // Bornes de VALIDATION (« Hors de », calendrier) : toute la colonne ou `scopeFilters`
  const minN = resolve(min, api.min, isDate ? NaN : 0);
  const maxN = resolve(max, api.max, isDate ? NaN : 100);
  const stepN = (() => {
    const e = Number(step);
    if (Number.isFinite(e) && e > 0) return e;
    const a = Number(api.step);
    if (Number.isFinite(a) && a > 0) return a;
    return isDate ? 86_400_000 : 1; // 1 jour en ms pour les dates
  })();

  // Bornes de validation exploitables (axe valide)
  const boundsKnown = Number.isFinite(minN) && Number.isFinite(maxN) && maxN > minN;

  // ── État interne semé par defaultValue* (non contrôlé — reset via `key`) ─
  // `low` = valeur unique / borne basse / « A → B » (plage de dates).
  // `high` = borne haute (plage numérique uniquement).
  const seedLow = () => {
    if (isDateRange && defaultValueLow && defaultValueHigh) {
      return `${defaultValueLow}${DATE_RANGE_SEP}${defaultValueHigh}`;
    }
    return defaultValueLow != null ? String(defaultValueLow) : '';
  };
  const [low, setLow] = useState(seedLow);
  const [high, setHigh] = useState(defaultValueHigh != null ? String(defaultValueHigh) : '');

  // Thumb en cours de drag ('low' | 'high' | null)
  const [dragging, setDragging] = useState(null);
  const railRef = useRef(null);

  // Identifiants stables pour lier <label htmlFor> ↔ inputs
  const uid = useId();
  const lowId = `${uid}-low`;
  const highId = `${uid}-high`;

  // ── Adaptateurs type ⇄ nombre (axe du slider) ───────────────────────────
  const toNumber = (str) => {
    if (str == null || str === '') return NaN;
    if (isDate) { const d = parseDate(str.trim(), dateOrder); return d ? d.getTime() : NaN; }
    return parseFloat(str);
  };
  const fromNumber = (n) => {
    if (isDate) return formatDate(new Date(n), dateOrder);
    if (valueType === 'integer') return String(Math.round(n));
    // float : on neutralise les artefacts binaires (0.300000004) sans sur-arrondir
    return String(parseFloat(n.toFixed(6)));
  };

  // ── Validité de TYPE (miroir de TypeAwareInput, pour décider la val. de valeur) ──
  const typeValidNumber = (str) => {
    if (str == null || str.trim?.() === '') return false;
    if (valueType === 'integer') return Number.isInteger(Number(str));
    return !Number.isNaN(parseFloat(str));
  };
  const dateRangeParts = (str) => {
    const [a, b] = (str || '').split(DATE_RANGE_SEP);
    const da = a ? parseDate(a.trim(), dateOrder) : null;
    const db = b ? parseDate(b.trim(), dateOrder) : null;
    return da && db ? [da.getTime(), db.getTime()] : null;
  };

  // ── Couple numérique SAISI (NaN pour une borne vide ou illisible) ────────
  // En plage de dates, chaque moitié de « A → B » est lue seule : une plage à moitié
  // saisie garde la position de la date déjà connue (contrairement à dateRangeParts,
  // qui exige les deux pour la validation).
  const currentPair = () => {
    if (isDateRange) {
      const [a, b] = (low || '').split(DATE_RANGE_SEP);
      return { lowN: toNumber(a), highN: toNumber(b) };
    }
    return { lowN: toNumber(low), highN: rangeMode ? toNumber(high) : undefined };
  };

  // ── Bornes de la PISTE (poignées) : `trackScope`, distinctes de la validation ──
  // Séparées pour qu'un autre critère ne rende jamais cette valeur « hors bornes » (elle
  // serait alors jugée invalide, et le périmètre des autres cartes oscillerait). Ordre :
  // props explicites > périmètre > bornes de validation (sans périmètre, périmètre vide
  // où min/max valent null, ou piste dégénérée).
  const trackBounds = () => {
    const explicit = Number.isFinite(boundToNum(min)) || Number.isFinite(boundToNum(max));
    const sMin = boundToNum(scoped.min);
    const sMax = boundToNum(scoped.max);
    if (explicit || trackScope == null || !Number.isFinite(sMin) || !Number.isFinite(sMax)) {
      return { trackMinN: minN, trackMaxN: maxN };
    }
    // Élargie pour contenir la valeur courante : les poignées ne sortent jamais de la piste,
    // même quand les autres critères excluent cette valeur — dans la limite des bornes
    // globales (au-delà, la poignée reste collée au bord, comme sans périmètre).
    const { lowN: a, highN: b } = currentPair();
    const values = [a, b].filter(Number.isFinite);
    let lo = Math.min(sMin, ...values);
    let hi = Math.max(sMax, ...values);
    if (boundsKnown) { lo = Math.max(lo, minN); hi = Math.min(hi, maxN); }
    return hi > lo ? { trackMinN: lo, trackMaxN: hi } : { trackMinN: minN, trackMaxN: maxN };
  };
  const { trackMinN, trackMaxN } = trackBounds();
  // Piste exploitable ⇒ la barre slider peut être rendue
  const trackKnown = Number.isFinite(trackMinN) && Number.isFinite(trackMaxN) && trackMaxN > trackMinN;
  const renderTrack = showSlider && trackKnown;

  // ── Utilitaires axe ─────────────────────────────────────────────────────
  // `clamp` vient de la couche transverse src/utils/math (cf. son en-tête) :
  // même signature (valeur, borne basse, borne haute) que la copie locale qu'il
  // remplace, et même résultat sur tout intervalle bien formé. Seul écart, sur
  // un intervalle INCOHÉRENT (minN > maxN, métadonnées de variable aberrantes) :
  // la copie locale renvoyait minN, la version partagée renvoie maxN. Aucun des
  // deux n'a de sens ici — l'axe est de toute façon indessinable.
  const pct = (v) => clamp(((v - trackMinN) / (trackMaxN - trackMinN)) * 100, 0, 100);
  const snap = (raw) => clamp(Math.round(raw / stepN) * stepN, trackMinN, trackMaxN);

  // ── Positions EFFECTIVES des poignées ───────────────────────────────────
  // Source unique pour le rendu des poignées et du remplissage, le clic sur le rail, le
  // clavier et applyThumb : la valeur saisie si elle est lisible, sinon l'extrémité de la
  // piste de son côté (trackMinN pour la borne basse, trackMaxN pour la haute). Une borne
  // vide vaut donc exactement là où sa poignée est dessinée : le premier mouvement de
  // l'autre poignée émet une plage complète [v, max] ou [min, v], jamais [v, v].
  const effectivePair = () => {
    const { lowN, highN } = currentPair();
    return {
      lowE: Number.isFinite(lowN) ? lowN : trackMinN,
      highE: rangeMode ? (Number.isFinite(highN) ? highN : trackMaxN) : undefined,
    };
  };

  // ── Verdict de VALEUR (booléen) émis au parent avec chaque onChange ─────
  // Miroir booléen de lowForced()/highForced() : rempli ET cohérent (type ok,
  // low ≤ high, dans les bornes si connues). Calculé sur les valeurs ÉMISES
  // (l'état low/high étant asynchrone) → remontée événementielle, sans effet
  const validFor = (lowStr, highStr) => {
    if (isDateRange) {
      const parts = dateRangeParts(lowStr);
      if (!parts) return false;
      const [a, b] = parts;
      if (a > b) return false;
      if (boundsKnown && (a < minN || b > maxN)) return false;
      return true;
    }
    if (dualInputs) {
      if (!typeValidNumber(lowStr) || !typeValidNumber(highStr)) return false;
      const lo = toNumber(lowStr);
      const hi = toNumber(highStr);
      if (lo > hi) return false;
      if (boundsKnown && (lo < minN || lo > maxN || hi < minN || hi > maxN)) return false;
      return true;
    }
    // Valeur unique (numérique ou date simple)
    const typeOk = isDate ? !!parseDate((lowStr ?? '').trim(), dateOrder) : typeValidNumber(lowStr);
    if (!typeOk) return false;
    const n = toNumber(lowStr);
    if (boundsKnown && (n < minN || n > maxN)) return false;
    return true;
  };

  // ── Émission vers le parent (chaînes) ───────────────────────────────────
  const emitSingle = (str) => { onChange?.({ value: str }); onValidityChange?.(validFor(str, high)); };
  const emitNumericRange = (lo, hi) => { onChange?.({ min: lo, max: hi }); onValidityChange?.(validFor(lo, hi)); };

  // ── Écriture d'un couple depuis le slider ───────────────────────────────
  const writePair = (aN, bN) => {
    if (isDateRange) {
      const s = `${fromNumber(aN)}${DATE_RANGE_SEP}${fromNumber(bN)}`;
      setLow(s);
      emitSingle(s);
    } else {
      const aStr = fromNumber(aN);
      const bStr = fromNumber(bN);
      setLow(aStr);
      setHigh(bStr);
      emitNumericRange(aStr, bStr);
    }
  };

  // Applique une valeur d'axe `v` au thumb `which` ('low' | 'high')
  const applyThumb = (which, v) => {
    if (!rangeMode) {
      const nv = snap(v);
      const str = fromNumber(nv);
      setLow(str);
      emitSingle(str);
      return;
    }
    // La borne non touchée garde sa position effective (cf. effectivePair) ; la borne
    // déplacée ne la franchit pas (low ≤ high).
    const { lowE, highE } = effectivePair();
    if (which === 'low') writePair(snap(Math.min(v, highE)), highE);
    else writePair(lowE, snap(Math.max(v, lowE)));
  };

  // ── Opération clavier d'un thumb (flèches / Home / End / PageUp-Down) ───
  // Part de la position effective du thumb, calcule la cible et délègue à `applyThumb`
  // (qui snappe, clampe low≤high et émet vers le parent).
  const handleThumbKey = (which, e) => {
    if (disabled) return;
    const { lowE, highE } = effectivePair();
    const base = which === 'low' ? lowE : highE;
    const big = stepN * 10; // pas large pour PageUp/PageDown

    let next;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowUp': next = base + stepN; break;
      case 'ArrowLeft': case 'ArrowDown': next = base - stepN; break;
      case 'PageUp': next = base + big; break;
      case 'PageDown': next = base - big; break;
      case 'Home': next = trackMinN; break;
      case 'End': next = trackMaxN; break;
      default: return;
    }
    e.preventDefault();
    applyThumb(which, next);
  };

  // ── Click sur le rail — déplace le thumb le plus proche ─────────────────
  const handleRailPointer = (e) => {
    if (disabled || !railRef.current) return;
    e.preventDefault();
    const rect = railRef.current.getBoundingClientRect();
    const p = clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100);
    const v = snap(trackMinN + (p / 100) * (trackMaxN - trackMinN));

    if (!rangeMode) { applyThumb('low', v); return; }
    // Poignée la plus proche, mesurée sur les positions dessinées (une borne vide est à
    // l'extrémité de la piste) ; à égalité, la poignée basse.
    const { lowE, highE } = effectivePair();
    applyThumb(Math.abs(v - lowE) <= Math.abs(v - highE) ? 'low' : 'high', v);
  };

  // ── Drag via Pointer Events sur window ──────────────────────────────────
  // Ref vers les valeurs lues par les handlers (bornes, `disabled`, `applyThumb` — qui
  // ferme lui-même sur low/high courants) : réassignée à CHAQUE render, donc toujours à
  // jour au moment d'un pointermove. Nécessaire car les listeners `window` exigent une
  // identité de fonction stable entre add/removeEventListener ; si l'effet dépendait de
  // low/high/minN/maxN (qui changent à chaque mouvement), il retirerait et remonterait
  // les listeners à chaque frame au lieu de les poser une seule fois par drag.
  const dragRef = useRef({});
  useEffect(() => {
    // Réassignation hors-render (règle des hooks : un ref ne se met pas à jour pendant
    // le rendu) — cet effet n'a pas de tableau de deps, il tourne donc après CHAQUE render.
    dragRef.current = { minN: trackMinN, maxN: trackMaxN, stepN, disabled, applyThumb };
  });

  useEffect(() => {
    if (!dragging) return undefined;
    const move = (e) => {
      const { minN, maxN, stepN, disabled, applyThumb } = dragRef.current;
      if (disabled || !railRef.current) return;
      const rect = railRef.current.getBoundingClientRect();
      const p = clamp(((e.clientX - rect.left) / rect.width) * 100, 0, 100);
      // Snap réimplémenté ici (plutôt qu'un appel à `snap()`) pour ne lire que des
      // valeurs fraîches issues de `dragRef` — la fonction `snap` du render fige ses
      // bornes au moment de la création de ce handler.
      const raw = minN + (p / 100) * (maxN - minN);
      const v = clamp(Math.round(raw / stepN) * stepN, minN, maxN);
      applyThumb(dragging, v);
    };
    const up = () => setDragging(null);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [dragging]);

  // ── Handlers de saisie clavier (via TypeAwareInput) ─────────────────────
  const handleLowChange = (v) => {
    if (disabled) return;
    setLow(v);
    if (dualInputs) emitNumericRange(v, high);
    else emitSingle(v);
  };
  const handleHighChange = (v) => {
    if (disabled) return;
    setHigh(v);
    emitNumericRange(low, v);
  };

  // ── Validation de VALEUR → verdict transmis aux inputs (forcedState) ────
  // Message « hors bornes » : nombres au format de `intlLocale` (séparateurs de milliers
  // et décimal), dates dans l'ordre `dateOrder` de la saisie. Six décimales au plus,
  // comme fromNumber : une borne arrondie à trois chiffres pourrait sembler contenir la
  // valeur refusée.
  const formatBound = (n) => (isDate
    ? formatDate(new Date(n), dateOrder)
    : new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 6 }).format(n));
  const outOfBounds = () => ({
    forcedState: 'error',
    forcedMessage: interpolate(labels.outOfBounds, { range: `${formatBound(minN)} – ${formatBound(maxN)}` }),
  });

  // Verdict du champ « low » (valeur unique, borne basse, ou plage de dates combinée).
  const lowForced = () => {
    if (!validate) return {};
    if (isDateRange) {
      const parts = dateRangeParts(low);
      if (!parts) return {}; // type invalide → TypeAwareInput affiche son erreur
      const [a, b] = parts;
      if (a > b) return { forcedState: 'error', forcedMessage: labels.startAfterEnd };
      if (boundsKnown && (a < minN || b > maxN)) return outOfBounds();
      return { forcedState: 'success', forcedMessage: '' };
    }
    if (isDate ? !parseDate((low ?? '').trim(), dateOrder) : !typeValidNumber(low)) return {};
    const n = toNumber(low);
    if (boundsKnown && (n < minN || n > maxN)) return outOfBounds();
    if (dualInputs && typeValidNumber(high) && n > toNumber(high)) {
      return { forcedState: 'error', forcedMessage: labels.mustBeBelowMax };
    }
    return { forcedState: 'success', forcedMessage: '' };
  };

  // Verdict du champ « high » (plage numérique uniquement).
  const highForced = () => {
    if (!validate || !dualInputs) return {};
    if (!typeValidNumber(high)) return {};
    const n = toNumber(high);
    if (boundsKnown && (n < minN || n > maxN)) return outOfBounds();
    if (typeValidNumber(low) && n < toNumber(low)) return { forcedState: 'error', forcedMessage: labels.mustBeAboveMin };
    return { forcedState: 'success', forcedMessage: '' };
  };

  // ── Positions du fill et des thumbs (positions effectives) ──────────────
  // Le remplissage relie les deux poignées telles qu'elles sont dessinées ; en valeur
  // unique, il va du début de la piste à la poignée.
  const { lowE, highE } = effectivePair();
  const fillLeft = rangeMode ? pct(lowE) : 0;
  const fillRight = rangeMode ? pct(highE) : pct(lowE);
  const fillWidth = Math.max(0, fillRight - fillLeft);

  // Libellés des champs selon le mode
  const lowLabel = isDateRange
    ? labels.rangeLabel
    : rangeMode ? labels.minLabel : isDate ? labels.dateLabel : labels.valueLabel;

  return (
    <div
      className={`constraint-field${disabled ? ' constraint-field--disabled' : ''}${inputsOnTop ? ' constraint-field--inputs-top' : ''}${className ? ` ${className}` : ''}`}
      style={style}>
      {renderTrack && (
        <div
          className="constraint-field__track"
          ref={railRef}
          onPointerDown={handleRailPointer}>
          <div className="constraint-field__rail" />
          <div
            className="constraint-field__fill"
            style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }} />
          <div
            className={`constraint-field__thumb constraint-field__thumb--low${dragging === 'low' ? ' constraint-field__thumb--dragging' : ''}`}
            style={{ left: `${pct(lowE)}%` }}
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-valuemin={trackMinN}
            aria-valuemax={rangeMode ? highE : trackMaxN}
            aria-valuenow={lowE}
            aria-valuetext={fromNumber(lowE)}
            aria-label={rangeMode ? labels.minValue : labels.valueLabel}
            onKeyDown={(e) => handleThumbKey('low', e)}
            onPointerDown={(e) => { e.stopPropagation(); setDragging('low'); }} />
          {rangeMode && (
            <div
              className={`constraint-field__thumb constraint-field__thumb--high${dragging === 'high' ? ' constraint-field__thumb--dragging' : ''}`}
              style={{ left: `${pct(highE)}%` }}
              role="slider"
              tabIndex={disabled ? -1 : 0}
              aria-valuemin={lowE}
              aria-valuemax={trackMaxN}
              aria-valuenow={highE}
              aria-valuetext={fromNumber(highE)}
              aria-label={labels.maxValue}
              onKeyDown={(e) => handleThumbKey('high', e)}
              onPointerDown={(e) => { e.stopPropagation(); setDragging('high'); }} />
          )}
        </div>
      )}

      <fieldset className="constraint-field__inputs">
        <legend className="constraint-field__legend">{rangeMode ? labels.boundsLegend : labels.valueLegend}</legend>
        <div className="constraint-field__input-group">
          <label className="constraint-field__input-label" htmlFor={lowId}>{lowLabel}</label>
          <TypeAwareInput
            intlLocale={intlLocale}
            dateMask={dateMask}
            dateOrder={dateOrder}
            firstDayOfWeek={firstDayOfWeek}
            labels={labelOverrides}
            id={lowId}
            inputType={valueType}
            dateMode={isDateRange ? 'range' : 'single'}
            // Bornes transmises au calendrier : les jours hors [min, max] y sont inertes
            minDate={isDate && boundsKnown ? new Date(minN) : undefined}
            maxDate={isDate && boundsKnown ? new Date(maxN) : undefined}
            value={low}
            validate={validate}
            disabled={disabled}
            onChange={handleLowChange}
            onCommit={onCommit}
            {...lowForced()} />
        </div>

        {dualInputs && (
          <>
            <span className="constraint-field__sep">—</span>
            <div className="constraint-field__input-group">
              <label className="constraint-field__input-label" htmlFor={highId}>{labels.maxLabel}</label>
              <TypeAwareInput
            intlLocale={intlLocale}
            dateMask={dateMask}
            dateOrder={dateOrder}
            firstDayOfWeek={firstDayOfWeek}
            labels={labelOverrides}
                id={highId}
                inputType={valueType}
                value={high}
                validate={validate}
                disabled={disabled}
                onChange={handleHighChange}
                onCommit={onCommit}
                {...highForced()} />
            </div>
          </>
        )}
      </fieldset>
    </div>
  );
};

export default ConstraintField;
