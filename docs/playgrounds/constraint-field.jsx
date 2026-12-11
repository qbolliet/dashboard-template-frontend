'use client';

// Importation des modules
import { useState } from 'react';
import ConstraintField from '@/components/filter/ConstraintField/ConstraintField';
import { expr } from '@/features/docs/utils/serializeJsx';

// =================================================================
// PLAYGROUND — ConstraintField
// =================================================================
// `onValidityChange` transmet un BOOLÉEN nu (rempli ET cohérent : type valide, low ≤ high, dans les
// bornes) — pas un objet {low, high, valid} — cf. le JSDoc de ConstraintField et son
// implémentation (`onValidityChange?.(validFor(...))`). Ce playground rend ce
// contrat visible.
//
// `min`/`max`/`step` sont fixés par type plutôt qu'exposés en contrôle : ce ne sont pas
// les props qu'on vient explorer ici (elles ont leur propre exemple de registry,
// `constraint-field-api-bounds`) — la question posée est « que fait rangeMode /
// showSlider / validate », pas « d'où viennent les bornes ».
//
// Remount via `key` (valueType + rangeMode) : le résultat affiché change de FORME
// (`{ value }` simple vs `{ min, max }` de plage) quand ces deux contrôles basculent —
// même rationale que CriterionCard dans le playground criterion-menu.

const BOUNDS = {
    integer: { min: 0, max: 100, step: 1 },
    float: { min: 0, max: 50, step: 0.1 },
    // Horodatages : une borne écrite en chaîne se lirait dans l'ordre de la langue.
    date: {
        min: expr('new Date(2024, 0, 1).getTime()', new Date(2024, 0, 1).getTime()),
        max: expr('new Date(2024, 11, 31).getTime()', new Date(2024, 11, 31).getTime()),
    },
};

export const controls = {
    valueType: {
        type: 'radio',
        options: ['integer', 'float', 'date'],
        labels: {
            integer: { fr: 'Entier', en: 'Integer' },
            float: { fr: 'Décimal', en: 'Decimal' },
            date: { fr: 'Date', en: 'Date' },
        },
        label: { fr: 'Type de valeur', en: 'Value type' },
        default: 'float',
        row: 0,
    },
    rangeMode: { type: 'boolean', label: { fr: 'Plage', en: 'Range' }, default: false, row: 1 },
    showSlider: { type: 'boolean', label: { fr: 'Curseur', en: 'Slider' }, default: true, row: 1 },
    validate: { type: 'boolean', label: { fr: 'Validation', en: 'Validation' }, default: true, row: 1 },
};

// Hauteur réservée au calendrier des dates, champ posé en haut du cadre.
export const frame = {
    '--docs-demo-content-width': 'min(100%, 24rem)',
    '--docs-demo-content-align': 'center',
    '--docs-demo-justify': 'flex-start',
    '--docs-demo-min-height': '30rem',
};

export const scaffold = {
    component: 'ConstraintField',
    imports: [
        "import { useState } from 'react';",
        "import ConstraintField from '@/components/filter/ConstraintField/ConstraintField';",
    ],
    dataCode: `// \`onChange\` remonte { min, max } pour une plage numérique, { value } sinon.
// \`onValidityChange\` remonte un booléen.
const [result, setResult] = useState(null);
const [valid, setValid] = useState(null);`,
    // `validate` : vrai par défaut dans le playground, faux dans le composant. L'omettre
    // ferait diverger le code de l'aperçu.
    always: ['min', 'max', 'step', 'validate', 'onChange', 'onValidityChange'],
};

export const hint = {
    fr: (
        <>
            Les deux callbacks s&apos;affichent sous le champ. Une plage numérique remonte{' '}
            <code>{'{ min, max }'}</code>. Les autres cas, plage de dates comprise, remontent{' '}
            <code>{'{ value }'}</code>.
        </>
    ),
    en: (
        <>
            Both callbacks show below the field. A numeric range emits{' '}
            <code>{'{ min, max }'}</code>. Every other case, date ranges included, emits{' '}
            <code>{'{ value }'}</code>.
        </>
    ),
};

/**
 * Maps the control values onto real `<ConstraintField>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({ valueType, ...rest }) => ({
    valueType,
    ...BOUNDS[valueType],
    onChange: expr('setResult', undefined),
    onValidityChange: expr('setValid', undefined),
    ...rest,
});

/**
 * Observer card: renders `<ConstraintField>` (itself uncontrolled — it has no `value`
 * prop) and mirrors its `onChange`/`onValidityChange` callbacks into local state so
 * the result is visible below the field.
 *
 * Split out so a `key` can remount IT: the result's SHAPE changes (`{ value }` vs
 * `{ min, max }`) when `valueType`/`rangeMode` flip, and a stale shape surviving the
 * flip would render nonsense — same rationale as CriterionCard in the criterion-menu
 * playground.
 *
 * @param {Object} props - Props forwarded to `<ConstraintField>`.
 * @returns {JSX.Element} The field and its live callback outputs.
 */
const ConstraintFieldCard = (props) => {
    const [result, setResult] = useState(null);
    const [valid, setValid] = useState(null);

    return (
        <>
            <ConstraintField {...props} onChange={setResult} onValidityChange={setValid} />
            <figure className="doc-playground__output">
                <figcaption>Callbacks — onChange / onValidityChange</figcaption>
                <pre>{JSON.stringify({ result, valid }, null, 2)}</pre>
            </figure>
        </>
    );
};

/**
 * Language props of the preview, injected at render and absent from the generated code.
 *
 * @param {Object} context - Language of the documentation page (`locale`, `dictionary`,
 *   `formats`, `operationLabels`).
 * @returns {Object} The wording and the date conventions of `<ConstraintField>`.
 */
export const i18n = ({ dictionary, formats }) => ({
    labels: { ...dictionary.calendar, ...dictionary.typeAwareInput, ...dictionary.constraintField },
    intlLocale: formats.intlLocale,
    dateMask: formats.dateMask,
    dateOrder: formats.dateOrder,
    firstDayOfWeek: formats.firstDayOfWeek,
});

/**
 * Live preview of the constraint-field playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {string} props.valueType - Value type, part of the remount key.
 * @param {boolean} props.rangeMode - Range mode, also part of the remount key.
 * @returns {JSX.Element} The rendered constraint-field card.
 */
const ConstraintFieldPlayground = ({ valueType, rangeMode, ...rest }) => (
    <ConstraintFieldCard
        key={`${valueType}-${rangeMode}`}
        valueType={valueType}
        rangeMode={rangeMode}
        {...rest} />
);

export default ConstraintFieldPlayground;
