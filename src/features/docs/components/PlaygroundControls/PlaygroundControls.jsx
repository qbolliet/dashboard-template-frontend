'use client';

// Importation des modules
import { useId } from 'react';
import './PlaygroundControls.scss';

// =================================================================
// CONTRÔLES DE PLAYGROUND — jeu unique de contrôles du dépôt
// =================================================================
// Seule implémentation de contrôles du dépôt, consommée par l'aiguilleur
// PlaygroundControlPanel.jsx (lui-même utilisé par <ComponentPlayground> et
// <TokenPlayground>). Le panneau choisit le contrôle selon le `type` du schéma ; ce
// fichier ne fait que les dessiner.
//
// RENDU : celui des « tweaks » du prototype (design-system/project/tweaks-panel.jsx),
// intégrés en barre au-dessus du cadre d'aperçu plutôt qu'en panneau flottant (§8.2 de
// DOCS_REFONTE_ARCHITECTURE.md) — interrupteur, contrôle segmenté, champ, curseur. Chaque
// contrôle porte son libellé AU-DESSUS de lui, en petit corps tertiaire ; l'interrupteur
// garde le sien à droite de la piste, comme un réglage système.
//
// Motifs ARIA :
//   • interrupteur : <button role="switch" aria-checked>. Le libellé est DANS le bouton,
//     ce qui en fait le nom accessible et rend toute la ligne cliquable ;
//   • contrôle segmenté (CtrlRadio) : role="group" + aria-labelledby, et aria-pressed sur
//     chaque <button>. On ne passe PAS par role="radiogroup"/role="radio" : la sémantique
//     radio impose un roving tabindex et une navigation aux flèches (cf. TabList.jsx) —
//     inutilement lourd pour une barre de réglages, alors qu'un groupe de boutons bascule
//     est le motif employé partout ailleurs dans le dépôt (ToolbarButton, CriterionCard,
//     ThemeToggleButton). Les tests e2e le ciblent ainsi (language-switcher.spec.ts) ;
//   • champs : <label htmlFor> + id, sans quoi le champ n'a aucun nom accessible.

/**
 * Normalizes an option to the `{ value, label }` shape.
 *
 * @param {Object|string|number} opt - Either a plain scalar or a `{ value, label }` object.
 * @returns {{value: *, label: string}} The normalized option.
 */
// Les appelants passent soit des valeurs nues (['horizontal', 'vertical']), soit des
// objets ({ value, label }) : on normalise ici plutôt que d'aligner les appels.
const toOption = (opt) => (opt !== null && typeof opt === 'object' ? opt : { value: opt, label: String(opt) });

/**
 * Segmented control: a group of mutually exclusive buttons, one of which is active.
 *
 * Values are compared and handed back RAW (no trip through a form element): `null`,
 * numbers and strings come back exactly as the schema declared them.
 *
 * @param {Object} props - Component props.
 * @param {string} props.label - Name of the group, shown above it and exposed as its accessible name.
 * @param {Array<Object|string|number>} props.options - Options, as scalars or `{ value, label }`.
 * @param {*} props.value - The currently selected option value.
 * @param {Function} props.onChange - Called with the newly selected value.
 * @returns {JSX.Element} The labelled segmented control.
 */
const CtrlRadio = ({ label, options, value, onChange }) => {
  // useId() garantit un identifiant stable entre le rendu serveur et l'hydratation.
  const labelId = useId();

  return (
    <div className="doc-pg-ctrl">
      <span className="doc-pg-ctrl__label" id={labelId}>{label}</span>
      <div className="doc-pg-seg" role="group" aria-labelledby={labelId}>
        {options.map((raw) => {
          const opt = toOption(raw);
          const active = value === opt.value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              className={`doc-pg-seg__option${active ? ' doc-pg-seg__option--active' : ''}`}
              // L'état n'est pas porté par la seule teinte du segment actif.
              aria-pressed={active}
              onClick={() => onChange(opt.value)}>
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Native `<select>`, for option lists too long for a segmented control.
 *
 * @param {Object} props - Component props.
 * @param {string} props.label - Visible label, linked to the field via `htmlFor`.
 * @param {Array<Object|string|number>} props.options - Options, as scalars or `{ value, label }`.
 * @param {string} props.value - The currently selected value.
 * @param {Function} props.onChange - Called with the newly selected value.
 * @returns {JSX.Element} The labelled select.
 */
const CtrlSelect = ({ label, options, value, onChange }) => {
  const uid = useId();

  return (
    <div className="doc-pg-ctrl">
      <label className="doc-pg-ctrl__label" htmlFor={uid}>{label}</label>
      <select
        id={uid}
        className="doc-pg-field doc-pg-field--select"
        value={value}
        onChange={(e) => onChange(e.target.value)}>
        {options.map((raw) => {
          const opt = toOption(raw);
          return <option key={String(opt.value)} value={opt.value}>{opt.label}</option>;
        })}
      </select>
    </div>
  );
};

/**
 * Boolean switch: a track and thumb, followed by its label.
 *
 * @param {Object} props - Component props.
 * @param {string} props.label - Text shown next to the track, which is also its accessible name.
 * @param {boolean} props.value - Current on/off state.
 * @param {Function} props.onChange - Called with the toggled state.
 * @returns {JSX.Element} The switch.
 */
const CtrlToggle = ({ label, value, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={!!value}
    className="doc-pg-switch"
    onClick={() => onChange(!value)}>
    {/* Piste et pastille décoratives : l'état est porté par aria-checked. */}
    <span className="doc-pg-switch__track" aria-hidden="true">
      <span className="doc-pg-switch__thumb" />
    </span>
    <span className="doc-pg-switch__label">{label}</span>
  </button>
);

/**
 * Free-text input paired with its label.
 *
 * @param {Object} props - Component props.
 * @param {string} props.label - Visible label, linked to the field via `htmlFor`.
 * @param {string} props.value - Current text value.
 * @param {string} [props.placeholder] - Placeholder shown when empty.
 * @param {Function} props.onChange - Called with the new text value.
 * @returns {JSX.Element} The labelled text field.
 */
const CtrlText = ({ label, value, placeholder, onChange }) => {
  const uid = useId();

  return (
    <div className="doc-pg-ctrl">
      <label className="doc-pg-ctrl__label" htmlFor={uid}>{label}</label>
      <input
        id={uid}
        type="text"
        className="doc-pg-field doc-pg-field--text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)} />
    </div>
  );
};

/**
 * Numeric field paired with its label, doubled by a slider when bounded.
 *
 * @param {Object} props - Component props.
 * @param {string} props.label - Visible label, linked to the field via `htmlFor`.
 * @param {number} props.value - Current numeric value.
 * @param {number} [props.min] - Lower bound.
 * @param {number} [props.max] - Upper bound.
 * @param {number} [props.step] - Increment of the stepper and the slider.
 * @param {string} [props.sliderLabel] - Accessible name of the slider, shown only when
 *   both `min` and `max` are set.
 * @param {Function} props.onChange - Called with the new value, already coerced to a number.
 * @returns {JSX.Element} The labelled number control.
 */
const CtrlNumber = ({ label, value, min, max, step, sliderLabel, onChange }) => {
  const uid = useId();
  // Le curseur n'a de sens que sur un intervalle fermé : sans borne, sa course serait
  // arbitraire (0-100 par défaut du navigateur) et mentirait sur les valeurs admises.
  const bounded = min !== undefined && max !== undefined;

  // Un champ vidé donne Number('') === 0, ce qui écraserait silencieusement la valeur par
  // un 0 hors bornes ; on retombe alors sur le minimum s'il existe.
  const handle = (e) => onChange(e.target.value === '' ? (min ?? 0) : Number(e.target.value));

  return (
    <div className="doc-pg-ctrl">
      <label className="doc-pg-ctrl__label" htmlFor={uid}>{label}</label>
      <div className="doc-pg-number">
        {bounded && (
          <input
            type="range"
            className="doc-pg-number__slider"
            value={value}
            min={min}
            max={max}
            step={step}
            aria-label={sliderLabel}
            onChange={handle} />
        )}
        <input
          id={uid}
          type="number"
          className="doc-pg-field doc-pg-field--number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={handle} />
      </div>
    </div>
  );
};

/**
 * Native color picker (hex) paired with its label.
 *
 * @param {Object} props - Component props.
 * @param {string} props.label - Visible label, linked to the field via `htmlFor`.
 * @param {string} props.value - Current color, as a `#rrggbb` string.
 * @param {Function} props.onChange - Called with the new color.
 * @returns {JSX.Element} The labelled color field.
 */
const CtrlColor = ({ label, value, onChange }) => {
  const uid = useId();

  return (
    <div className="doc-pg-ctrl">
      <label className="doc-pg-ctrl__label" htmlFor={uid}>{label}</label>
      <input
        id={uid}
        type="color"
        className="doc-pg-swatch"
        value={value}
        onChange={(e) => onChange(e.target.value)} />
    </div>
  );
};

export { CtrlRadio, CtrlSelect, CtrlToggle, CtrlText, CtrlNumber, CtrlColor };
