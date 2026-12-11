'use client';

// Importation des modules
import { useState } from 'react';
import TypeAwareInput from '@/components/filter/TypeAwareInput/TypeAwareInput';
import { expr } from '@/features/docs/utils/serializeJsx';

// =================================================================
// PLAYGROUND — TypeAwareInput
// =================================================================
// `inputType` + `dateMode` couvrent de façon interactive les cinq cas usuels (texte,
// entier, décimal, date, plage de dates) : les deux derniers ne sont que
// `inputType="date"` croisé avec `dateMode`.
//
// `dateMode` n'a d'effet qu'avec `inputType="date"` (le composant l'ignore sinon) ; le
// contrôle reste affiché en permanence plutôt que masqué conditionnellement — un
// contrôle qui disparaît puis réapparaît est plus déroutant qu'un contrôle inerte, et le
// `hint` ci-dessous le documente explicitement.

export const controls = {
    inputType: {
        type: 'radio',
        options: ['text', 'integer', 'float', 'date'],
        labels: {
            text: { fr: 'Texte', en: 'Text' },
            integer: { fr: 'Entier', en: 'Integer' },
            float: { fr: 'Décimal', en: 'Decimal' },
            date: { fr: 'Date', en: 'Date' },
        },
        label: { fr: 'Type de valeur', en: 'Value type' },
        default: 'text',
        row: 0,
    },
    dateMode: {
        type: 'select',
        options: ['single', 'range'],
        labels: {
            single: { fr: 'Date unique', en: 'Single date' },
            range: { fr: 'Plage', en: 'Range' },
        },
        label: { fr: 'Mode de date', en: 'Date mode' },
        default: 'single',
        row: 1,
    },
    validate: { type: 'boolean', label: { fr: 'Validation', en: 'Validation' }, default: false, row: 1 },
};

// Le calendrier s'ouvre sous le champ : le cadre réserve sa hauteur et pose le champ en haut.
export const frame = {
    '--docs-demo-content-width': 'min(100%, 20rem)',
    '--docs-demo-content-align': 'center',
    '--docs-demo-justify': 'flex-start',
    '--docs-demo-min-height': '26rem',
};

export const scaffold = {
    component: 'TypeAwareInput',
    imports: [
        "import { useState } from 'react';",
        "import TypeAwareInput from '@/components/filter/TypeAwareInput/TypeAwareInput';",
    ],
    dataCode: `// \`value\` est un état contrôlé ; sa forme dépend d'inputType/dateMode (chaîne
// simple, ou « date → date » en plage de dates, écrite selon dateMask).
const [value, setValue] = useState('');`,
    always: ['value', 'onChange'],
};

export const hint = {
    fr: (
        <>
            <code>Mode de date</code> n&apos;agit qu&apos;avec le type <code>Date</code>. Ouvrez
            le calendrier avec le bouton à droite du champ.
        </>
    ),
    en: (
        <>
            <code>Date mode</code> only applies to the <code>Date</code> type. Open the calendar
            with the button on the right of the field.
        </>
    ),
};

/**
 * Maps the control values onto real `<TypeAwareInput>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = (values) => ({
    ...values,
    value: expr('value', undefined),
    onChange: expr('setValue', undefined),
});

/**
 * Controlled input card, holding the state `<TypeAwareInput>` expects.
 *
 * Split out so a `key` can remount IT: the value's SHAPE changes drastically between
 * types (a bare number string vs. a "A → B" date range) — seeding `useState` from a
 * prop and syncing via effect is exactly the pattern this repo refuses (cf.
 * CriterionCard in the criterion-menu playground for the same rationale).
 *
 * @param {Object} props - Component props.
 * @param {string} props.inputType - Expected value type.
 * @param {string} props.dateMode - Date selection mode (date type only).
 * @param {boolean} props.validate - Whether real-time validation feedback is enabled.
 * @param {Object} props.localeProps - Wording and date conventions of the page language.
 * @returns {JSX.Element} The rendered input.
 */
const TypeAwareInputCard = ({ inputType, dateMode, validate, ...localeProps }) => {
    const [value, setValue] = useState('');

    return (
        <TypeAwareInput
            inputType={inputType}
            dateMode={dateMode}
            validate={validate}
            {...localeProps}
            value={value}
            onChange={setValue} />
    );
};

/**
 * Language props of the preview, injected at render and absent from the generated code.
 *
 * @param {Object} context - Language of the documentation page (`locale`, `dictionary`,
 *   `formats`, `operationLabels`).
 * @returns {Object} The wording and the date conventions of `<TypeAwareInput>`.
 */
export const i18n = ({ dictionary, formats }) => ({
    labels: { ...dictionary.calendar, ...dictionary.typeAwareInput },
    intlLocale: formats.intlLocale,
    dateMask: formats.dateMask,
    dateOrder: formats.dateOrder,
    firstDayOfWeek: formats.firstDayOfWeek,
});

/**
 * Live preview of the type-aware-input playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {string} props.inputType - Expected value type, also the remount key.
 * @returns {JSX.Element} The rendered input card.
 */
const TypeAwareInputPlayground = ({ inputType, dateMode, validate, ...localeProps }) => (
    <TypeAwareInputCard
        key={inputType}
        inputType={inputType}
        dateMode={dateMode}
        validate={validate}
        {...localeProps} />
);

export default TypeAwareInputPlayground;
