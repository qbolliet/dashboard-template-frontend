'use client';

// Importation des modules
import { useState } from 'react';
import SelectMenu from '@/components/filter/SelectMenu/SelectMenu';
import { expr } from '@/features/docs/utils/serializeJsx';

// =================================================================
// PLAYGROUND — SelectMenu
// =================================================================
// La matière des CINQ combinaisons (simple/multi croisé avec groupé, plus une
// désactivée) devient interactive via deux contrôles (`allowMulti`, `grouped`) plutôt
// que cinq blocs JSX séparés ; la combinaison désactivée figée (avec une valeur
// preselectionnée, cas particulier du composant) reste un exemple de registry
// (`select-menu-disabled`), pas un axe de contrôle.
//
// `grouped` N'EST PAS une prop de SelectMenu : le mode groupé se déduit des métadonnées du
// champ (`Metadata.parentName`). `country` a pour parent `region`, donc il s'affiche en
// groupes ; `sector` n'a pas de parent, donc il reste plat. Le contrôle est traduit dans
// `toProps` en choisissant le champ, pas en posant une prop.
//
// Alimentation par l'API : SelectMenu appelle lui-même `useSelectOptions` en interne dès
// qu'on lui passe `fieldName` — le playground n'a pas besoin d'appeler le hook, seulement
// de transmettre la prop.

export const controls = {
    allowMulti: { type: 'boolean', label: { fr: 'Sélection multiple', en: 'Multiple selection' }, default: false, row: 0 },
    grouped: { type: 'boolean', label: { fr: 'Options groupées', en: 'Grouped options' }, default: false, row: 0 },
    disabled: { type: 'boolean', label: { fr: 'Désactivé', en: 'Disabled' }, default: false, row: 1 },
    validate: { type: 'boolean', label: { fr: 'Coloration « rempli »', en: 'Filled styling' }, default: false, row: 1 },
};

// Largeur d'un champ de formulaire. La liste est portalée sur document.body : le cadre
// n'a pas à lui réserver de place.
export const frame = {
    '--docs-demo-content-width': 'min(100%, 20rem)',
    '--docs-demo-content-align': 'center',
};

export const scaffold = {
    component: 'SelectMenu',
    imports: [
        "import { useState } from 'react';",
        "import SelectMenu from '@/components/filter/SelectMenu/SelectMenu';",
    ],
    dataCode: `// \`value\` est un état contrôlé : tableau de { value, label }, même en sélection simple.
const [value, setValue] = useState([]);`,
    always: ['fieldName', 'value', 'onChange'],
};

export const hint = {
    fr: (
        <>
            <code>Options groupées</code> change de champ : <code>country</code> a un parent,{' '}
            <code>sector</code> n&apos;en a pas. En sélection simple, <code>Désactivé</code>{' '}
            avec une valeur choisie affiche son seul libellé.
        </>
    ),
    en: (
        <>
            <code>Grouped options</code> switches the field: <code>country</code> has a parent,{' '}
            <code>sector</code> has none. In single mode, <code>Disabled</code> with a chosen
            value shows its label only.
        </>
    ),
};

/**
 * Maps the control values onto real `<SelectMenu>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({ grouped, ...rest }) => ({
    fieldName: grouped ? 'country' : 'sector',
    value: expr('value', undefined),
    onChange: expr('setValue', undefined),
    ...rest,
});

/**
 * Controlled select card, holding the state `<SelectMenu>` expects.
 *
 * Split out so a `key` can remount IT: a multi-selection surviving into single mode
 * (or option identities shifting when the field, hence the grouping, changes) would leave
 * an inconsistent `value` behind — seeding `useState` from a prop and syncing the two
 * via an effect is exactly the pattern this repo refuses (cf. CriterionCard in the
 * criterion-menu playground for the same rationale).
 *
 * @param {Object} props - Component props.
 * @param {string} props.fieldName - API field name (grouped when its metadata has a `parentName`).
 * @param {boolean} props.allowMulti - Whether multi-selection is enabled.
 * @param {boolean} props.disabled - Whether the menu is disabled.
 * @param {boolean} props.validate - Whether success styling is enabled.
 * @param {Object} props.labels - Wording in the page language.
 * @returns {JSX.Element} The rendered select menu.
 */
const SelectMenuCard = ({ fieldName, allowMulti, disabled, validate, labels }) => {
    const [value, setValue] = useState([]);

    return (
        <SelectMenu
            fieldName={fieldName}
            allowMulti={allowMulti}
            disabled={disabled}
            validate={validate}
            labels={labels}
            value={value}
            onChange={setValue} />
    );
};

/**
 * Language props of the preview, injected at render and absent from the generated code.
 *
 * @param {Object} context - Language of the documentation page (`locale`, `dictionary`,
 *   `formats`, `operationLabels`).
 * @returns {Object} The `labels` prop of `<SelectMenu>`.
 */
export const i18n = ({ dictionary }) => ({ labels: dictionary.selectMenu });

/**
 * Live preview of the select-menu playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {boolean} props.allowMulti - Whether multi-selection is enabled.
 * @param {string} props.fieldName - Field, translated from the `grouped` control.
 * @returns {JSX.Element} The rendered select card.
 */
const SelectMenuPlayground = ({ fieldName, allowMulti, disabled, validate, labels }) => (
    <SelectMenuCard
        key={`${allowMulti}-${fieldName}`}
        fieldName={fieldName}
        allowMulti={allowMulti}
        disabled={disabled}
        validate={validate}
        labels={labels} />
);

export default SelectMenuPlayground;
