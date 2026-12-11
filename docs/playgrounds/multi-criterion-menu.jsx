'use client';

// Importation des modules
import { useState } from 'react';
import MultiCriterionMenu from '@/features/filter/components/MultiCriterionMenu/MultiCriterionMenu';
import { useVariableMetadata, metadataToVariables } from '@/features/filter/sources/useVariableMetadata';
import { treeToSQL } from '@/features/filter/utils/filterEngine';
import { connectorsFrom } from '@/features/filter/utils/filterTypes';
import { filterLabels } from '@/features/filter/utils/filterLabels';
import { expr } from '@/features/docs/utils/serializeJsx';
import { useDocsLocale } from '@/features/docs/providers/DocsLocaleProvider';
import { localizeText } from '@/features/docs/utils/localizeText';

// =================================================================
// PLAYGROUND — MultiCriterionMenu
// =================================================================
// DEUX CONTRÔLES NE SONT PAS DES PROPS : `showFilter` et `showClause` pilotent les panneaux
// de sortie affichés sous le composant (`structuredFilters` et la clause lisible). Ils
// restent hors du code généré, d'où `scaffold.omit`.
//
// `maxCriteria` : le contrôle expose 0 pour « illimité » parce qu'un champ numérique vide
// n'a pas de sens ; le composant, lui, attend `null`. La traduction est dans `toProps`.

// Sous-ensemble de démonstration : 4 numériques + 2 dates + 3 catégoriels + 2 textes.
const DEMO_FIELDS = [
    'gdp', 'inflation', 'chomage', 'dette_pib',
    'date_obs', 'date_pub',
    'country', 'sector', 'indicator',
    'libelle', 'source',
];

// Deux cartes de départ complètes : elles montrent dès l'ouverture un connecteur, la clause
// et une valeur dépendante (la liste des pays suit le critère sur le PIB).
const INITIAL_CRITERIA = [
    { variable: 'gdp', operation: 'GT', value: '105', typeFamily: 'NUMBER' },
    { variable: 'country', operation: 'IN', value: [{ value: 'Allemagne', label: 'Allemagne' }], typeFamily: 'TEXT', isCategorical: true, connectorBefore: 'AND' },
];

const INITIAL_CRITERIA_CODE = [
    'const initialCriteria = [',
    "  { variable: 'gdp', operation: 'GT', value: '105', typeFamily: 'NUMBER' },",
    "  { variable: 'country', operation: 'IN', value: [{ value: 'Allemagne', label: 'Allemagne' }], typeFamily: 'TEXT', isCategorical: true, connectorBefore: 'AND' },",
    '];',
].join('\n');

const OUTPUT_TEXT = {
    filter: { fr: 'structuredFilters (filtre envoyé à l’API)', en: 'structuredFilters (filter sent to the API)' },
    clause: { fr: 'Clause lisible', en: 'Readable clause' },
    unbalanced: { fr: ' — parenthèses déséquilibrées', en: ' — unbalanced brackets' },
};

export const controls = {
    orientation: {
        type: 'radio',
        options: ['horizontal', 'vertical'],
        labels: { horizontal: { fr: 'Horizontale', en: 'Horizontal' }, vertical: { fr: 'Verticale', en: 'Vertical' } },
        label: { fr: 'Orientation', en: 'Orientation' },
        default: 'horizontal',
        row: 0,
    },
    wrap: { type: 'boolean', label: { fr: 'Retour à la ligne', en: 'Wrap' }, default: false, row: 0 },
    addMode: {
        type: 'radio',
        options: ['button', 'auto'],
        labels: { button: { fr: 'Bouton', en: 'Button' }, auto: { fr: 'Automatique', en: 'Automatic' } },
        label: { fr: 'Ajout d’une carte', en: 'Adding a card' },
        default: 'button',
        row: 1,
    },
    maxCriteria: {
        type: 'number',
        label: { fr: 'Plafond de cartes (0 : aucun)', en: 'Card limit (0: none)' },
        min: 0,
        max: 8,
        step: 1,
        default: 0,
        row: 1,
    },
    parentheses: { type: 'boolean', label: { fr: 'Parenthèses', en: 'Brackets' }, default: true, row: 2 },
    showConnectors: { type: 'boolean', label: { fr: 'Connecteurs', en: 'Connectors' }, default: true, row: 2 },
    dependentValues: { type: 'boolean', label: { fr: 'Valeurs dépendantes', en: 'Dependent values' }, default: true, row: 2 },
    validate: { type: 'boolean', label: { fr: 'Validation', en: 'Validation' }, default: false, row: 3 },
    footer: { type: 'boolean', label: { fr: 'Pastille de validité', en: 'Validity badge' }, default: false, row: 3 },
    showLabels: { type: 'boolean', label: { fr: 'Libellés des lignes', en: 'Row labels' }, default: false, row: 3 },
    showOperations: { type: 'boolean', label: { fr: 'Ligne Opération', en: 'Operation row' }, default: true, row: 3 },
    showSlider: { type: 'boolean', label: { fr: 'Curseur', en: 'Slider' }, default: false, row: 3 },
    showFilter: { type: 'boolean', label: { fr: 'Afficher structuredFilters', en: 'Show structuredFilters' }, default: true, row: 4 },
    showClause: { type: 'boolean', label: { fr: 'Afficher la clause', en: 'Show the clause' }, default: true, row: 4 },
};

export const scaffold = {
    component: 'MultiCriterionMenu',
    imports: [
        "import { useState } from 'react';",
        "import MultiCriterionMenu from '@/features/filter/components/MultiCriterionMenu/MultiCriterionMenu';",
        "import { useVariableMetadata, metadataToVariables } from '@/features/filter/sources/useVariableMetadata';",
        "import { resolveOperationLabels } from '@/features/filter/utils/filterTypes';",
        "import operations from '@config/filter/operations.json';",
    ],
    dataCode: [
        INITIAL_CRITERIA_CODE,
        '// `result.structuredFilters` est le filtre à passer aux requêtes de l’API.',
        'const [result, setResult] = useState(null);',
        'const { fields } = useVariableMetadata();',
        'const variables = metadataToVariables(fields);',
        "const operationLabels = resolveOperationLabels(operations, 'fr', 'fr');",
    ].join('\n'),
    omit: ['showFilter', 'showClause'],
    always: ['variables', 'operationLabels', 'defaultCriteria', 'onChange'],
};

export const hint = {
    fr: (
        <>
            <code>wrap</code> n&apos;agit qu&apos;en orientation horizontale. Avec les données
            de démonstration, seules les colonnes PIB, Date d&apos;observation et Pays ont des
            lignes. Un critère sur une autre colonne vide les valeurs proposées ailleurs.
        </>
    ),
    en: (
        <>
            <code>wrap</code> only applies to the horizontal orientation. With the demo data,
            only the GDP, observation date and country columns have rows. A criterion on
            another column empties the values offered elsewhere.
        </>
    ),
};

// Chaque feuille de l'arbre porte un drapeau `complete` : un critère auquel il manque la
// variable, l'opération ou la valeur produit un « ? » dans la clause.
const isComplete = (node) =>
    node.type === 'criterion' ? node.complete : node.children.every(isComplete);

/**
 * Maps the control values onto real `<MultiCriterionMenu>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({ maxCriteria, ...rest }) => ({
    variables: expr('variables', undefined),
    operationLabels: expr('operationLabels', undefined),
    defaultCriteria: expr('initialCriteria', INITIAL_CRITERIA),
    onChange: expr('setResult', undefined),
    // 0 dans le contrôle = pas de plafond = `null` pour le composant.
    maxCriteria: maxCriteria > 0 ? maxCriteria : null,
    ...rest,
});

/**
 * Language props of the preview, injected at render and absent from the generated code.
 *
 * @param {Object} context - Language of the documentation page (`locale`, `dictionary`,
 *   `formats`, `operationLabels`).
 * @returns {Object} The wording, operation labels, connectors and date conventions of
 *   `<MultiCriterionMenu>`.
 */
export const i18n = ({ dictionary, formats, operationLabels }) => ({
    labels: filterLabels(dictionary),
    operationLabels,
    connectorOptions: connectorsFrom(dictionary.filter),
    intlLocale: formats.intlLocale,
    dateMask: formats.dateMask,
    dateOrder: formats.dateOrder,
    firstDayOfWeek: formats.firstDayOfWeek,
});

/**
 * Live preview of the multi-criterion-menu playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @returns {JSX.Element} The rendered menu, with its two output panels.
 */
// Props listées une à une plutôt que ramassées par un reste : `variables` et `onChange`
// sont fournis ICI, et les récupérer pour les jeter laisserait des variables inutilisées.
const MultiCriterionMenuPlayground = ({
    showFilter, showClause, defaultCriteria, maxCriteria,
    orientation, wrap, addMode, parentheses, showConnectors,
    validate, footer, showLabels, showOperations, showSlider, dependentValues,
    // Langue de la page (cf. `i18n`) : libellés, opérations, connecteurs, dates.
    labels, operationLabels, connectorOptions, intlLocale, dateMask, dateOrder, firstDayOfWeek,
}) => {
    const { locale, defaultLocale } = useDocsLocale();
    const text = (value) => localizeText(value, locale, defaultLocale);
    const { fields } = useVariableMetadata();
    const allVars = metadataToVariables(fields);
    const variables = DEMO_FIELDS
        .map((name) => allVars.find((variable) => variable.value === name))
        .filter(Boolean);

    // Sortie du composant : { criteria, tree, balanced, serial, structuredFilters }.
    const [result, setResult] = useState(null);
    // Une clause aux parenthèses ouvertes ou à critère incomplet n'est pas affichée.
    const clause = result?.balanced && isComplete(result.tree) ? treeToSQL(result.tree) : '';

    return (
        <>
            <MultiCriterionMenu
                variables={variables}
                labels={labels}
                operationLabels={operationLabels}
                connectorOptions={connectorOptions}
                intlLocale={intlLocale}
                dateMask={dateMask}
                dateOrder={dateOrder}
                firstDayOfWeek={firstDayOfWeek}
                defaultCriteria={defaultCriteria}
                onChange={setResult}
                maxCriteria={maxCriteria}
                orientation={orientation}
                wrap={wrap}
                addMode={addMode}
                parentheses={parentheses}
                showConnectors={showConnectors}
                validate={validate}
                footer={footer}
                showLabels={showLabels}
                showOperations={showOperations}
                showSlider={showSlider}
                dependentValues={dependentValues} />

            {showClause && (
                <figure className="doc-playground__output">
                    <figcaption>
                        {text(OUTPUT_TEXT.clause)}
                        {result && !result.balanced && text(OUTPUT_TEXT.unbalanced)}
                    </figcaption>
                    <pre>{clause ? `WHERE ${clause}` : '—'}</pre>
                </figure>
            )}

            {showFilter && (
                <figure className="doc-playground__output">
                    <figcaption>{text(OUTPUT_TEXT.filter)}</figcaption>
                    <pre>{result?.structuredFilters ? JSON.stringify(result.structuredFilters, null, 2) : '—'}</pre>
                </figure>
            )}
        </>
    );
};

export default MultiCriterionMenuPlayground;
