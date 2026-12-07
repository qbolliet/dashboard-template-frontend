'use client';

// Importation des modules
import Badge from '@/components/ui/Badge/Badge';

// =================================================================
// PLAYGROUND — Badge
// =================================================================
// `text` est le contenu du badge et non une prop : listé dans `scaffold.omit`, il n'écrit
// aucun attribut et ne sert qu'aux enfants. `variant` est dans `always` : la molette part
// de `success` (plus parlant que le neutre), qui n'est pas le défaut du composant.

// La gélule garde la largeur de son texte, centrée dans le cadre.
export const frame = { '--docs-demo-content-align': 'center' };

export const controls = {
    variant: {
        type: 'radio',
        options: ['success', 'warning', 'neutral'],
        labels: {
            success: { fr: 'Succès', en: 'Success' },
            warning: { fr: 'Alerte', en: 'Warning' },
            neutral: { fr: 'Neutre', en: 'Neutral' },
        },
        label: { fr: 'Variante', en: 'Variant' },
        default: 'success',
        row: 0,
    },
    text: {
        type: 'text',
        label: { fr: 'Libellé', en: 'Label' },
        default: { fr: 'Validé', en: 'Approved' },
        row: 0,
    },
};

export const scaffold = {
    component: 'Badge',
    imports: ["import Badge from '@/components/ui/Badge/Badge';"],
    omit: ['text'],
    always: ['variant'],
    children: ({ text }) => `  ${text}`,
};

export const hint = {
    fr: (
        <>
            La variante colore le point, le fond et le texte. Écrivez l&apos;état dans le libellé :
            la couleur seule ne l&apos;annonce pas.
        </>
    ),
    en: (
        <>
            The variant colors the dot, the background and the text. Write the status in the label:
            color alone does not announce it.
        </>
    ),
};

/**
 * Live preview of the badge playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {string} props.text - Demo-only content of the badge.
 * @param {string} props.variant - Semantic state.
 * @returns {JSX.Element} The rendered badge.
 */
const BadgePlayground = ({ text, variant }) => <Badge variant={variant}>{text}</Badge>;

export default BadgePlayground;
