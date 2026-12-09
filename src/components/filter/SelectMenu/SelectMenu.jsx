'use client';

// Importation des modules
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import VisuallyHidden from '@/components/common/VisuallyHidden';
import { CheckIcon, CrossIcon, ChevronIcon } from '@/components/icons';
import { useSelectOptions, matchesOption } from './useSelectOptions';
import { useDebouncedValue } from '@/hooks/debounce/useDebouncedValue';
import { useFloatingPosition } from '@/hooks/floating/useFloatingPosition';
import { mergeLabels } from '@/utils/i18n/mergeLabels';
import { interpolate } from '@/utils/i18n/interpolate';
import './SelectMenu.scss';

// Défauts français, surchargeables par la prop `labels` (cf. mergeLabels). La prop
// `placeholder` reste distincte et prioritaire : elle nomme CE menu (« Choisir un pays »),
// là où `labels.placeholder` est le mot générique de repli.
const DEFAULT_LABELS = {
  placeholder: 'Sélectionner…',
  selectAll: 'Tout sélectionner',
  remove: 'Retirer {value}',
  filterField: 'Filtrer {field}',
  filterOptions: 'Filtrer les options',
  openList: 'Ouvrir la liste',
  closeList: 'Fermer la liste',
  noResults: 'Aucun résultat',
  loading: 'Chargement…',
  loadError: 'Impossible de charger les options.',
  outOfScope: 'Hors périmètre',
};

// Valeur du groupe « Hors périmètre » (clé React de son en-tête), distincte des codes de
// groupe renvoyés par l'API.
const OUT_OF_SCOPE_GROUP = '__out-of-scope__';

/**
 * Menu déroulant de sélection (simple ou multiple) avec support de recherche
 * et d'options groupées.
 *
 * @param {string}   [fieldName]  - Nom du champ API (ex: "country"). Nécessaire sans `options`.
 * @param {string}   [catalog]    - Catalogue API (ex: "macroeconomics").
 * @param {string}   [schema]     - Schéma API dans le catalogue.
 * @param {boolean}  [allowMulti] - Active la sélection multiple.
 * @param {boolean}  [clearable]  - Single uniquement : reclicker l'option déjà choisie la
 *   désélectionne (défaut). À `false`, la valeur reste choisie : pour un champ qui doit
 *   toujours porter une valeur (ex. l'opération d'un critère de filtre).
 * @param {string}   [groupField] - Champ de groupe ; sa présence force le mode groupé. Sans
 *   lui, le mode est déduit de `Metadata.parentName` du champ (un champ hiérarchique est groupé).
 * @param {boolean}  [grouped]    - Mode groupé (true) ou plat (false) quand l'appelant le
 *   connaît déjà (`parentName` de la variable) : évite la requête de schéma qui le déduirait.
 * @param {?Object}  [scopeFilters] - Scope of the values offered (`FilterNode`, root =
 *   group), sent as `structuredFilters` with the options request: only the values held by
 *   a row satisfying it are listed, and the search runs inside it. Same name and meaning
 *   as on ConstraintField / useRangeBounds; unlike the slider, a menu has no validation
 *   to keep apart, so one prop is enough — the menu never invalidates nor drops a
 *   selection on the basis of its options. A selected value the scope no longer offers
 *   stays selected and is listed first (under an « out of scope » group in grouped mode),
 *   when the reference list is complete. An empty scope shows the empty message, never the
 *   global options. Ignored with static `options`. Undefined (default): whole column.
 * @param {{value: string, label: string}[]} [options] - Liste statique d'options ;
 *   si fournie, court-circuite useSelectOptions (filtrage client uniquement, groupé non supporté).
 * @param {boolean}  [loading]    - The options are being loaded. For a caller that loads
 *   the static `options` itself; with `fieldName`, it adds to the loading state of the
 *   internal request. While loading, the list shows its current options under
 *   `aria-busy="true"`, or `labels.loading` when it has none.
 * @param {(Error|boolean)} [error] - The options could not be loaded (same scope as
 *   `loading`): the list shows `labels.loadError` above the options it still has. The
 *   empty message (`labels.noResults`) only appears outside loading and error.
 * @param {Array}    value        - Tableau des valeurs sélectionnées [{value, label}].
 * @param {Function} onChange     - (newValues: {value, label}[]) => void.
 * @param {boolean}  [disabled]   - Disables the menu. A single-select menu holding one value
 *   then renders its label alone, without field nor list.
 * @param {string}   [placeholder] - Placeholder naming THIS menu. Falls back to
 *   `labels.placeholder`, the generic wording.
 * @param {Object}   [labels] - Wording overrides, merged over the French defaults.
 * @param {boolean}  [compact]    - Variante compacte (hauteur réduite, petits caractères, centré).
 * @param {boolean}  [validate]   - Active la coloration succès quand une valeur est choisie
 *   (aucune validation réelle : simple retour visuel « rempli »). Désactivé par défaut.
 * @param {string}   [id]         - Id of the combobox input, for an external
 *   `<label htmlFor>`; also the base of the listbox ARIA ids (unique across instances).
 *   With an `id` and no `aria-label` / `aria-labelledby`, the input gets no `aria-label`:
 *   the caller's `<label htmlFor={id}>` names it.
 * @param {string}   [aria-labelledby] - Id(s) of the element(s) naming the combobox.
 *   Highest priority: no `aria-label` is set alongside it.
 * @param {string}   [aria-label] - Accessible name of the combobox, for a caller that
 *   renders no visible label. Second priority, after `aria-labelledby`. Without either
 *   and without `id`, the name is `labels.filterField` (with `fieldName`) or
 *   `labels.filterOptions`.
 * @param {string}   [className]  - Classe(s) additionnelle(s) fusionnée(s) sur le conteneur racine.
 * @param {Object}   [style]      - Styles inline additionnels fusionnés sur le conteneur racine.
 * @returns {JSX.Element}
 */
const SelectMenu = ({
  fieldName,
  catalog,
  schema,
  allowMulti = false,
  clearable = true,
  groupField,
  grouped: groupedProp,
  scopeFilters,
  options,
  loading: loadingProp = false,
  error: errorProp = false,
  value = [],
  onChange,
  disabled = false,
  placeholder,
  compact = false,
  validate = false,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  className = '',
  style,
  labels: labelOverrides,
}) => {
  const labels = mergeLabels(DEFAULT_LABELS, labelOverrides);
  const resolvedPlaceholder = placeholder ?? labels.placeholder;
  // État local : ouverture du dropdown, terme de recherche, curseur clavier
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [highlighted, setHighlighted] = useState(-1);

  // Références pour la détection du click extérieur et le focus de l'input
  const containerRef = useRef(null);
  const filterRef = useRef(null);
  // Référence du dropdown portalé (hors de containerRef dans le DOM une fois ouvert)
  const dropdownRef = useRef(null);

  // Position (viewport) du dropdown, portalé sur document.body pour échapper à
  // tout ancêtre scrollable/overflow.
  const dropdownPos = useFloatingPosition(containerRef, open);

  // Terme amorti → clé de requête du hook (réseau). Le filtrage d'affichage reste
  // immédiat : seul le fetch est amorti, la liste déjà chargée se filtre à la frappe.
  // En mode `options` statique, useSelectOptions est désactivé (enabled: !options) et
  // son résultat serait de toute façon jeté : on fige l'entrée du hook (chaîne
  // constante) pour qu'il ne reprogramme aucun minuteur à chaque frappe.
  const debouncedFilter = useDebouncedValue(options ? '' : filter, 250);

  // Récupération des options via hook — désactivée (aucun fetch) quand `options` prop
  // est fournie : le résultat serait de toute façon jeté au profit du filtrage statique.
  // `grouped` vient du hook : champ de groupe explicite, sinon `parentName` du champ.
  // Statique : jamais groupé.
  // `scopeFilters` restreint les options au périmètre (cf. docstring).
  const {
    options: hookOptions, groups: hookGroups, grouped: hookGrouped, baseValues,
    exhaustive, loading: hookLoading, error: hookError,
  } = useSelectOptions({
    fieldName, catalog, schema, grouped: groupedProp, groupField, scopeFilters,
    searchTerm: debouncedFilter, enabled: !options,
  });

  // État de chargement : celui de l'appelant (props) s'ajoute à celui du hook. En mode
  // API, une recherche encore dans le délai d'amorti compte aussi comme un chargement
  // quand la liste de référence est tronquée : la réponse viendra du serveur, et le
  // filtrage local des options déjà là ne dit pas encore « aucun résultat ».
  const searchPending = !options && !exhaustive && filter.trim() !== debouncedFilter.trim();
  const loading = loadingProp || hookLoading || searchPending;
  const error = Boolean(errorProp || hookError);

  // Mode statique : filtrage client sur la prop `options` ; groupé non supporté.
  const grouped = !options && hookGrouped;
  const filteredStatic = options
    ? (filter
        ? options.filter((o) => o.label.toLowerCase().includes(filter.toLowerCase()))
        : options)
    : null;

  // Filtrage d'affichage LOCAL immédiat par-dessus les options déjà chargées par le
  // hook : la liste se filtre à chaque frappe même si le terme amorti n'a pas encore
  // atteint le hook. Même règle que l'API (code OU libellé) : un filtre sur le seul
  // libellé masquerait les options qu'elle a trouvées par leur code (« 0101 » sur nc8).
  const localMatch = (o) => matchesOption(o, filter);
  const filteredHookOptions = filter ? hookOptions.filter(localMatch) : hookOptions;
  const filteredHookGroups = filter
    ? hookGroups
        .map((g) => ({ ...g, options: g.options.filter(localMatch) }))
        .filter((g) => g.options.length > 0)
    : hookGroups;

  // Options et groupes offerts (dans le périmètre s'il y en a un)
  const scopedOptions = filteredStatic ?? filteredHookOptions;
  const scopedGroups  = options ? [] : filteredHookGroups;

  // Sélection hors périmètre : une valeur choisie qu'un AUTRE critère a exclue du
  // périmètre n'est jamais retirée ni invalidée — elle reste dans `value` (tags, valeur
  // affichée, filtre émis). La liste la montre aussi, cochée, en tête (dans un groupe
  // « Hors périmètre » en mode groupé), pour qu'elle reste décochable : la retirer
  // élargirait le périmètre des autres cartes, qui se rétréciraient à leur tour
  // (oscillation). On ne conclut que face à une liste de référence COMPLÈTE (`baseValues`) :
  // tronquée (plus de 50 valeurs), elle ne dit pas ce qui manque. La recherche en cours
  // s'y applique comme aux autres options.
  const outOfScope = scopeFilters && baseValues
    ? value.filter((v) => !baseValues.has(String(v.value)) && matchesOption(v, filter))
    : [];

  // Options et groupes affichés : hors périmètre d'abord, puis le périmètre
  const displayOptions = grouped ? scopedOptions : [...outOfScope, ...scopedOptions];
  const displayGroups = grouped && outOfScope.length > 0
    ? [{ group: { value: OUT_OF_SCOPE_GROUP, label: labels.outOfScope }, options: outOfScope }, ...scopedGroups]
    : scopedGroups;

  // Ensemble des valeurs sélectionnées — accès O(1) lors du rendu des options.
  const selectedSet = new Set(value.map((v) => v.value));

  // Liste à plat des options OFFERTES visibles (« tout sélectionner », message vide). Les
  // sélections hors périmètre n'en font pas partie : « tout désélectionner » les préserve
  // comme il préserve le hors-filtre, et elles ne masquent pas un périmètre vide.
  const flatVisible = grouped ? scopedGroups.flatMap((g) => g.options) : scopedOptions;

  // Résout le libellé d'une valeur sélectionnée depuis les options chargées : le
  // parent peut ne transmettre qu'un id (`{ value }`) sans libellé lorsque les
  // options sont chargées par le hook interne.
  // Repli : libellé fourni, puis id brut.
  const labelFor = (v) => flatVisible.find((o) => o.value === v.value)?.label ?? v.label ?? v.value;

  // Construction des lignes navigables du dropdown :
  // « all » (multi), en-têtes de groupe, puis options. L'ordre dicte la nav clavier.
  const buildNavRows = () => {
    const rows = [];
    if (allowMulti && flatVisible.length > 0) rows.push({ kind: 'all' });
    if (grouped) {
      displayGroups.forEach((g) => {
        rows.push({ kind: 'group', group: g.group, options: g.options });
        g.options.forEach((opt) => rows.push({ kind: 'option', opt }));
      });
    } else {
      displayOptions.forEach((opt) => rows.push({ kind: 'option', opt }));
    }
    return rows;
  };
  const navRows = buildNavRows();

  // Présence d'au moins une option offerte (sinon message « aucun résultat ») : un
  // périmètre vide l'affiche même sous des sélections hors périmètre — c'est une
  // information juste, pas un repli sur les options globales.
  const hasOptionRows = flatVisible.length > 0;

  // ── Mutations de sélection ──────────────────────────────────────
  // Toutes émettent un nouveau tableau [{value, label}] via onChange.

  // Bascule d'une option : remplace la sélection en mode single-option, 
  // l'ajoute/retire en mode multi-select.
  const toggle = (opt) => {
    if (disabled) return;
    const isSelected = selectedSet.has(opt.value);
    const next = allowMulti
      ? isSelected ? value.filter((v) => v.value !== opt.value) : [...value, opt]
      : isSelected && clearable ? [] : [opt];
    // Re-sélection d'une valeur non effaçable : rien à émettre, on referme seulement.
    if (!allowMulti && isSelected && !clearable) {
      setOpen(false);
      return;
    }
    onChange?.(next);
    // En single, la sélection ferme le dropdown
    if (!allowMulti) setOpen(false);
  };

  // « Tout sélectionner » : coche/décoche l'ensemble des options visibles
  const toggleAll = () => {
    if (disabled) return;
    const allIn = flatVisible.length > 0 && flatVisible.every((o) => selectedSet.has(o.value));
    const visibleSet = new Set(flatVisible.map((o) => o.value));
    const next = allIn
      // Décochage : on retire uniquement les options visibles (préserve le hors-filtre)
      ? value.filter((v) => !visibleSet.has(v.value))
      // Cochage : on complète la sélection avec les visibles manquantes
      : [...value, ...flatVisible.filter((o) => !selectedSet.has(o.value))];
    onChange?.(next);
  };

  // Bascule d'un groupe entier (multi uniquement) avec préservation du hors-groupe
  const toggleGroup = (groupOptions) => {
    if (disabled || !allowMulti) return;
    const ids = new Set(groupOptions.map((o) => o.value));
    const allIn = groupOptions.every((o) => selectedSet.has(o.value));
    const next = allIn
      ? value.filter((v) => !ids.has(v.value))
      : [...value, ...groupOptions.filter((o) => !selectedSet.has(o.value))];
    onChange?.(next);
  };

  // Suppression d'un tag — stoppe la propagation pour ne pas rouvrir le champ
  const remove = (val, e) => {
    e.stopPropagation();
    if (disabled) return;
    onChange?.(value.filter((v) => v.value !== val));
  };

  // ── Effets ──────────────────────────────────────────────────────

  // Fermeture quand le focus quitte le composant (Tab, Maj+Tab, focus déplacé par script).
  // `relatedTarget` est l'élément qui reçoit le focus : la liste reste ouverte s'il est
  // dans le champ (boutons des tags) ou dans le dropdown, portalé hors de containerRef.
  // Rien n'est empêché : Tab poursuit sa route normale. Un `relatedTarget` nul (clic sur
  // une zone non focusable, fenêtre quittée) ferme aussi ; les clics DANS le composant
  // n'y mènent pas, leur mousedown étant neutralisé (cf. keepFocus).
  const handleBlur = (e) => {
    const next = e.relatedTarget;
    if (containerRef.current?.contains(next) || dropdownRef.current?.contains(next)) return;
    setOpen(false);
  };

  // Ordre des événements d'un clic : mousedown → blur de l'input → click. Sans
  // intervention, cliquer une option (un <li>, non focusable) retirerait le focus de
  // l'input au mousedown, fermerait la liste au blur, et le click tomberait sur une liste
  // démontée. Empêcher l'action par défaut du mousedown garde le focus en place : la
  // liste reste ouverte jusqu'à la sélection. L'input lui-même garde son comportement
  // natif (placement du curseur, sélection du texte, prise de focus).
  const keepFocus = (e) => {
    if (e.target !== filterRef.current) e.preventDefault();
  };

  // Fermeture au click extérieur (mousedown sur le document). Le dropdown étant
  // portalé sur document.body, il n'est plus un descendant DOM de containerRef :
  // on vérifie aussi dropdownRef pour ne pas fermer sur un click à l'intérieur.
  useEffect(() => {
    const handler = (e) => {
      const insideContainer = containerRef.current?.contains(e.target);
      const insideDropdown = dropdownRef.current?.contains(e.target);
      if (!insideContainer && !insideDropdown) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Navigation clavier — gérée via onKeyDown sur le conteneur (le focus est dans
  // l'input de filtre quand le dropdown est ouvert).
  const handleKeyDown = (e) => {
    if (!open) return;
    // Échap ferme depuis n'importe quel élément du composant ; les autres touches ne
    // pilotent la liste que depuis l'input (aria-activedescendant). Sur le bouton d'un
    // tag, Entrée doit retirer le tag, pas choisir la ligne surlignée.
    if (e.key === 'Escape') { setOpen(false); return; }
    if (e.target !== filterRef.current) return;

    // Une ligne est navigable si ce n'est pas un en-tête de groupe non interactif (single)
    const isInteractive = (row) => row && (row.kind !== 'group' || allowMulti);

    // Déplacement cyclique du curseur en sautant les lignes non interactives
    const move = (dir) => setHighlighted((prev) => {
      let i = prev;
      for (let n = 0; n < navRows.length; n++) {
        i += dir;
        if (i < 0) i = navRows.length - 1;
        if (i >= navRows.length) i = 0;
        if (isInteractive(navRows[i])) return i;
      }
      return prev;
    });

    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const row = navRows[highlighted];
      if (!row) return;
      if (row.kind === 'all') toggleAll();
      else if (row.kind === 'group') toggleGroup(row.options);
      else toggle(row.opt);
    }
  };

  // ── Rendu ───────────────────────────────────────────────────────

  // Cas spécial : single désactivé avec une valeur → label statique, sans contrôle
  if (disabled && !allowMulti && value.length === 1) {
    return (
      <span className={`select-static${compact ? ' select-static--compact' : ''}${className ? ` ${className}` : ''}`} style={style}>
        {labelFor(value[0])}
      </span>
    );
  }

  // Ouvre/ferme le dropdown puis place le focus sur l'input de filtre.
  // Le curseur clavier est réinitialisé pour repartir du haut de la liste.
  const openAndFocus = () => {
    setHighlighted(-1);
    setOpen(true);
    setTimeout(() => filterRef.current?.focus(), 50);
  };

  // Chevron et zone du champ hors input : bascule. Leur mousedown est neutralisé
  // (keepFocus) : la fermeture laisse le focus où il était, sans repasser par l'onFocus de
  // l'input qui rouvrirait aussitôt la liste.
  const toggleList = () => {
    if (open) setOpen(false);
    else openAndFocus();
  };

  // Clic dans le champ. Sur l'input lui-même, le focus (mousedown) a DÉJÀ ouvert la liste
  // via onFocus : basculer ici la refermerait dans la foulée, d'où un champ qui semblait
  // ne jamais s'ouvrir au clic. On ouvre donc sans basculer.
  const handleFieldClick = (e) => {
    if (e.target === filterRef.current) {
      setHighlighted(-1);
      setOpen(true);
      return;
    }
    toggleList();
  };

  // Identifiant du listbox, exposé via aria-controls sur le combobox. L'`id` externe
  // prime : il garantit l'unicité quand plusieurs selects partagent le même fieldName.
  const listboxId = `${id || `select-${fieldName || 'options'}`}-listbox`;
  // Id stable d'une ligne navigable, ciblé par aria-activedescendant
  const rowId = (i) => `${listboxId}-row-${i}`;
  // Ligne actuellement surlignée (pour aria-activedescendant de l'input)
  const activeDescendant = open && highlighted >= 0 ? rowId(highlighted) : undefined;

  // Nom accessible de l'input, par priorité : aria-labelledby de l'appelant (aucun
  // aria-label à côté), puis son aria-label, puis rien quand un `id` est fourni (le
  // <label htmlFor> de l'appelant nomme le champ ; un aria-label le masquerait), enfin le
  // libellé générique.
  const defaultName = fieldName ? interpolate(labels.filterField, { field: fieldName }) : labels.filterOptions;
  const inputAriaLabel = ariaLabelledBy ? undefined : ariaLabel ?? (id ? undefined : defaultName);

  // État de validité : succès dès qu'une valeur est sélectionnée
  const isSingleSelected = !allowMulti && value.length === 1;
  const containerClass = [
    'select-container',
    compact && 'select-container--compact',
    open && 'select-container--open',
    validate && value.length > 0 && 'select-container--success',
    disabled && 'select-container--disabled',
    className,
  ].filter(Boolean).join(' ');

  // Rendu d'une ligne du dropdown selon son type
  const renderRow = (row, i) => {
    const isHL = highlighted === i;

    // Ligne « tout sélectionner » (multi) avec case reflétant l'état global
    if (row.kind === 'all') {
      const allChecked = flatVisible.length > 0 && flatVisible.every((o) => selectedSet.has(o.value));
      const someChecked = !allChecked && flatVisible.some((o) => selectedSet.has(o.value));
      const checkClass = [
        'select-check',
        allChecked && 'select-check--checked',
        someChecked && 'select-check--indeterminate',
      ].filter(Boolean).join(' ');
      return (
        <li key="__all" id={rowId(i)} role="option" aria-selected={allChecked}
          className={`select-option select-option--all ${isHL ? 'select-option--highlighted' : ''}`}
          onMouseEnter={() => setHighlighted(i)}
          onClick={toggleAll}>
          <span className={checkClass}>
            {allChecked ? <CheckIcon /> : someChecked ? <span className="select-check-dash" /> : null}
          </span>
          <span className="select-label">{labels.selectAll}</span>
        </li>
      );
    }

    // En-tête de groupe
    if (row.kind === 'group') {
      // Single : simple titre non interactif
      if (!allowMulti) {
        return (
          <li key={`g-${row.group.value}`} id={rowId(i)} role="presentation" className="select-group">
            <span className="select-group-label">{row.group.label}</span>
          </li>
        );
      }
      // Multi : case de groupe avec état coché / indéterminé
      const allIn = row.options.every((o) => selectedSet.has(o.value));
      const someIn = !allIn && row.options.some((o) => selectedSet.has(o.value));
      const checkClass = [
        'select-check',
        allIn && 'select-check--checked',
        someIn && 'select-check--indeterminate',
      ].filter(Boolean).join(' ');
      return (
        <li key={`g-${row.group.value}`} id={rowId(i)} role="presentation"
          className={`select-group select-group--interactive ${isHL ? 'select-group--highlighted' : ''}`}
          onMouseEnter={() => setHighlighted(i)}
          onClick={() => toggleGroup(row.options)}>
          <span className={checkClass}>
            {allIn ? <CheckIcon /> : someIn ? <span className="select-check-dash" /> : null}
          </span>
          <span className="select-group-label">{row.group.label}</span>
        </li>
      );
    }

    // Option simple
    const { opt } = row;
    const isSelected = selectedSet.has(opt.value);
    const optionClass = [
      'select-option',
      grouped && 'select-option--child',
      isSelected && 'select-option--selected',
      isHL && 'select-option--highlighted',
    ].filter(Boolean).join(' ');
    return (
      <li key={opt.value} id={rowId(i)} role="option" aria-selected={isSelected}
        className={optionClass}
        onMouseEnter={() => setHighlighted(i)}
        onClick={() => toggle(opt)}>
        {/* Multi : case à cocher ; single : ✓ à gauche du label sélectionné */}
        {allowMulti && (
          <span className={`select-check ${isSelected ? 'select-check--checked' : ''}`}>
            {isSelected && <CheckIcon />}
          </span>
        )}
        {!allowMulti && isSelected && <CheckIcon className="select-single-check" />}
        <span className="select-label">{opt.label}</span>
      </li>
    );
  };

  return (
    <div
      ref={containerRef}
      className={containerClass}
      style={style}
      onKeyDown={handleKeyDown}
      onMouseDown={keepFocus}
      onBlur={handleBlur}>

      {/* Zone champ : tags (multi) ou valeur unique (single) + input de filtre */}
      <div
        className={`select-field ${isSingleSelected ? 'select-field--centered' : ''}`}
        onClick={handleFieldClick}>

        {/* Multi : liste de tags supprimables */}
        {allowMulti && value.length > 0 && (
          <ul className="select-tags">
            {value.map((v) => (
              <li key={v.value} className="select-tag">
                {labelFor(v)}
                <button type="button" className="select-tag-remove"
                  onClick={(e) => remove(v.value, e)}>
                  <CrossIcon />
                  <VisuallyHidden>{interpolate(labels.remove, { value: labelFor(v) })}</VisuallyHidden>
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Single : valeur sélectionnée affichée en clair */}
        {isSingleSelected && <span className="select-single">{labelFor(value[0])}</span>}

        {/* Input de filtre — masqué (mais focusable) quand une valeur single est affichée */}
        <input
          ref={filterRef}
          id={id}
          type="text"
          className={`select-filter ${isSingleSelected ? 'select-filter--hidden' : ''}`}
          placeholder={value.length === 0 ? resolvedPlaceholder : ''}
          value={filter}
          disabled={disabled}
          onChange={(e) => { setFilter(e.target.value); setOpen(true); setHighlighted(-1); }}
          onFocus={() => setOpen(true)}
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeDescendant}
          aria-label={inputAriaLabel}
          aria-labelledby={ariaLabelledBy}
        />
      </div>

      {/* Bouton chevron — non atteignable au Tab (le champ porte déjà le focus) */}
      <button type="button" className="select-toggle" onClick={toggleList} tabIndex={-1}>
        <ChevronIcon direction={open ? 'up' : 'down'} />
        <VisuallyHidden>{open ? labels.closeList : labels.openList}</VisuallyHidden>
      </button>

      {/* Dropdown : liste ARIA des options, portalée sur document.body pour échapper
          à tout ancêtre scrollable/overflow (position calculée par useFloatingPosition).
          Ses événements React remontent jusqu'au conteneur malgré le portail : son
          mousedown passe donc par keepFocus, et le focus reste dans l'input. */}
      {open && dropdownPos && createPortal(
        <ul
          ref={dropdownRef}
          id={listboxId}
          className="select-dropdown"
          role="listbox"
          aria-multiselectable={allowMulti || undefined}
          aria-busy={loading || undefined}
          style={{ position: 'fixed', top: dropdownPos.top, left: dropdownPos.left, width: dropdownPos.width }}
        >
          {/* Erreur : en tête, au-dessus des options éventuellement encore là */}
          {error && <li className="select-empty select-empty--error" role="presentation">{labels.loadError}</li>}
          {navRows.map((row, i) => renderRow(row, i))}
          {/* Liste vide : « Chargement… » pendant le chargement, « Aucun résultat » une fois
              chargée. Pendant une recherche, les options précédentes restent affichées
              (aria-busy) plutôt que remplacées par la ligne de chargement. */}
          {!hasOptionRows && !error && (
            <li className="select-empty" role="presentation">{loading ? labels.loading : labels.noResults}</li>
          )}
        </ul>,
        document.body,
      )}
    </div>
  );
};

export default SelectMenu;
