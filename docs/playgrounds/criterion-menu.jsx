'use client';

// Importation des modules
import { useState } from 'react';
import CriterionMenu from '@/features/filter/components/CriterionMenu/CriterionMenu';
import { useVariableMetadata, metadataToVariables } from '@/features/filter/sources/useVariableMetadata';
import { isDateFamily, isNumericFamily } from '@/features/filter/utils/filterTypes';
import { filterLabels } from '@/features/filter/utils/filterLabels';
import { expr } from '@/features/docs/utils/serializeJsx';

// =================================================================
// PLAYGROUND — CriterionMenu
// =================================================================
// Une seule carte, et un contrôle qui choisit le TYPE de la variable : le champ de saisie
// et les opérations changent avec lui. Les combinaisons figées (colonne verrouillée,
// parenthèses) sont des exemples de registry.
//
// `kind` n'est pas une prop du composant : il choisit le critère de départ, dans l'aperçu
// comme dans le code généré (`scaffold.dataCode` est une fonction des props).

// Critères de départ par type : la valeur réelle (aperçu) et son écriture (code généré).
const SEEDS = {
    number: { variable: 'gdp', operation: 'BETWEEN', value: { min: 100, max: 110 }, typeFamily: 'NUMBER', isCategorical: false },
    date: { variable: 'date_obs', operation: 'BETWEEN', value: '', typeFamily: 'DATE', isCategorical: false },
    category: { variable: 'indicator', operation: 'IN', value: [], typeFamily: 'TEXT', isCategorical: true },
    text: { variable: 'libelle', operation: 'EQ', value: '', typeFamily: 'TEXT', isCategorical: false },
};

const SEED_CODE = {
    number: "{ variable: 'gdp', operation: 'BETWEEN', value: { min: 100, max: 110 }, typeFamily: 'NUMBER', isCategorical: false }",
    date: "{ variable: 'date_obs', operation: 'BETWEEN', value: '', typeFamily: 'DATE', isCategorical: false }",
    category: "{ variable: 'indicator', operation: 'IN', value: [], typeFamily: 'TEXT', isCategorical: true }",
    text: "{ variable: 'libelle', operation: 'EQ', value: '', typeFamily: 'TEXT', isCategorical: false }",
};

export const controls = {
    kind: {
        type: 'radio',
        options: ['number', 'date', 'category', 'text'],
        labels: {
            number: { fr: 'Nombre', en: 'Number' },
            date: { fr: 'Date', en: 'Date' },
            category: { fr: 'Catégorie', en: 'Category' },
            text: { fr: 'Texte', en: 'Text' },
        },
        label: { fr: 'Type de variable', en: 'Variable type' },
        default: 'number',
        row: 0,
    },
    validate: { type: 'boolean', label: { fr: 'Validation', en: 'Validation' }, default: false, row: 1 },
    footer: { type: 'boolean', label: { fr: 'Pastille de validité', en: 'Validity badge' }, default: false, row: 1 },
    showLabels: { type: 'boolean', label: { fr: 'Libellés des lignes', en: 'Row labels' }, default: false, row: 1 },
    showSlider: { type: 'boolean', label: { fr: 'Curseur', en: 'Slider' }, default: true, row: 1 },
    parentheses: { type: 'boolean', label: { fr: 'Parenthèses', en: 'Brackets' }, default: false, row: 2 },
    showOperation: { type: 'boolean', label: { fr: 'Ligne Opération', en: 'Operation row' }, default: true, row: 2 },
    lockedVariable: { type: 'boolean', label: { fr: 'Variable figée', en: 'Locked variable' }, default: false, row: 2 },
};

export const scaffold = {
    component: 'CriterionMenu',
    imports: [
        "import { useState } from 'react';",
        "import CriterionMenu from '@/features/filter/components/CriterionMenu/CriterionMenu';",
        "import { useVariableMetadata, metadataToVariables } from '@/features/filter/sources/useVariableMetadata';",
        "import { resolveOperationLabels } from '@/features/filter/utils/filterTypes';",
        "import operations from '@config/filter/operations.json';",
    ],
    dataCode: ({ kind }) => [
        `const [criterion, setCriterion] = useState(${SEED_CODE[kind]});`,
        'const { fields } = useVariableMetadata();',
        'const variables = metadataToVariables(fields);',
        "const operationLabels = resolveOperationLabels(operations, 'fr', 'fr');",
    ].join('\n'),
    // Molette de démonstration : elle n'existe que dans le playground.
    omit: ['kind'],
    // `showSlider` part allumé dans le playground, alors que le composant l'éteint par
    // défaut : la règle « défaut omis » le retirerait du code.
    always: ['criterion', 'onChange', 'variables', 'operationLabels', 'showSlider'],
};

export const hint = {
    fr: (
        <>
            Le curseur ne concerne que les nombres et les dates. La pastille de validité
            demande aussi <code>validate</code>.
        </>
    ),
    en: (
        <>
            The slider only applies to numbers and dates. The validity badge also requires{' '}
            <code>validate</code>.
        </>
    ),
};

/**
 * Maps the control values onto real `<CriterionMenu>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({ kind, ...rest }) => ({
    criterion: expr('criterion', SEEDS[kind]),
    onChange: expr('setCriterion', undefined),
    variables: expr('variables', undefined),
    operationLabels: expr('operationLabels', undefined),
    kind,
    ...rest,
});

/**
 * Controlled criterion card, holding the state `<CriterionMenu>` expects.
 *
 * Split out so a `key` can remount IT: seeding `useState` from a prop in the parent
 * would keep the previous type's criterion when the type control changes, and syncing
 * the two with an effect is exactly the pattern this repo refuses.
 *
 * @param {Object} props - Component props.
 * @param {Object} props.seed - Initial criterion.
 * @returns {JSX.Element} The rendered card.
 */
const CriterionCard = ({ seed, ...rest }) => {
    const [criterion, setCriterion] = useState(seed);

    return <CriterionMenu criterion={criterion} onChange={setCriterion} {...rest} />;
};

/**
 * Language props of the preview, injected at render and absent from the generated code.
 *
 * @param {Object} context - Language of the documentation page (`locale`, `dictionary`,
 *   `formats`, `operationLabels`).
 * @returns {Object} The wording, operation labels and date conventions of `<CriterionMenu>`.
 */
export const i18n = ({ dictionary, formats, operationLabels }) => ({
    labels: filterLabels(dictionary),
    operationLabels,
    intlLocale: formats.intlLocale,
    dateMask: formats.dateMask,
    dateOrder: formats.dateOrder,
    firstDayOfWeek: formats.firstDayOfWeek,
});

/**
 * Live preview of the criterion-menu playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {string} props.kind - Demo-only knob selecting the seeded variable type.
 * @param {boolean} props.lockedVariable - Disables the variable select; the preview then
 *   offers the seeded variable alone.
 * @param {Object} props.labels - Wording of the page language (see `i18n`), like the
 *   operation labels and the four date conventions below it.
 * @returns {JSX.Element} The rendered criterion card.
 */
const CriterionMenuPlayground = ({
    kind, validate, footer, showLabels, showSlider, parentheses, showOperation, lockedVariable,
    labels, operationLabels, intlLocale, dateMask, dateOrder, firstDayOfWeek,
}) => {
    const { fields } = useVariableMetadata();
    const allVars = metadataToVariables(fields);

    // Sous-ensemble de variables cohérent avec le type sélectionné : proposer une date
    // dans une carte numérique n'apprendrait rien sur la prop qu'on manipule.
    const kindVars = allVars.filter((variable) => {
        if (kind === 'category') return variable.isCategorical;
        if (kind === 'date') return !variable.isCategorical && isDateFamily(variable.typeFamily);
        if (kind === 'number') return !variable.isCategorical && isNumericFamily(variable.typeFamily);
        return !variable.isCategorical && !isNumericFamily(variable.typeFamily) && !isDateFamily(variable.typeFamily);
    });

    // Variable figée : une seule variable sélectionnable, celle déjà posée pour ce type.
    const variables = lockedVariable
        ? kindVars.filter((variable) => variable.value === SEEDS[kind].variable)
        : kindVars;

    return (
        <CriterionCard
            key={kind}
            seed={SEEDS[kind]}
            variables={variables}
            labels={labels}
            operationLabels={operationLabels}
            intlLocale={intlLocale}
            dateMask={dateMask}
            dateOrder={dateOrder}
            firstDayOfWeek={firstDayOfWeek}
            validate={validate}
            footer={footer}
            showLabels={showLabels}
            showSlider={showSlider}
            parentheses={parentheses}
            showOperation={showOperation}
            lockedVariable={lockedVariable} />
    );
};

export default CriterionMenuPlayground;
