'use client';

// Importation des modules
import Tooltip from '@/components/filter/Tooltip/Tooltip';

// =================================================================
// PLAYGROUND — Tooltip
// =================================================================
// Porté depuis la section « Tooltip » de /filter-primitives, qui n'exposait aucun
// contrôle (quatre cellules figées, une par position).
//
// `content` et `trigger` sont des contrôles `text` pour que leurs défauts suivent la
// langue de la page. `content` est une prop du composant. `trigger` est le texte du bouton
// enveloppé : listé dans `scaffold.omit`, il n'écrit aucun attribut et ne sert qu'aux
// enfants.

// L'ancre garde la largeur de son contenu, centrée : étirée par le cadre, elle centrerait
// la bulle sur toute la colonne. En `block`, la règle du composant l'emporte.
export const frame = { '--docs-demo-content-align': 'center' };

export const controls = {
    position: {
        type: 'radio',
        options: ['top', 'bottom', 'left', 'right'],
        labels: {
            top: { fr: 'Haut', en: 'Top' },
            bottom: { fr: 'Bas', en: 'Bottom' },
            left: { fr: 'Gauche', en: 'Left' },
            right: { fr: 'Droite', en: 'Right' },
        },
        label: { fr: 'Position', en: 'Position' },
        default: 'top',
        row: 0,
    },
    disabled: { type: 'boolean', label: { fr: 'Désactivée', en: 'Disabled' }, default: false, row: 1 },
    block: { type: 'boolean', label: { fr: 'Pleine largeur', en: 'Full width' }, default: false, row: 1 },
    content: {
        type: 'text',
        label: { fr: 'Texte de la bulle', en: 'Bubble text' },
        default: { fr: "Texte d'aide", en: 'Help text' },
        row: 2,
    },
    trigger: {
        type: 'text',
        label: { fr: 'Texte du bouton', en: 'Button text' },
        default: { fr: 'Survoler', en: 'Hover me' },
        row: 2,
    },
};

export const scaffold = {
    component: 'Tooltip',
    imports: [
        "import Tooltip from '@/components/filter/Tooltip/Tooltip';",
    ],
    omit: ['trigger'],
    always: ['content'],
    children: ({ trigger }) => `  <button type="button">${trigger}</button>`,
};

export const hint = {
    fr: (
        <>
            Survolez le bouton ou placez le focus dessus, puis appuyez sur <code>Échap</code>.
            Une bulle sans texte ou désactivée ne s&apos;affiche pas.
        </>
    ),
    en: (
        <>
            Hover or focus the button, then press <code>Escape</code>. A disabled or empty
            tooltip does not show.
        </>
    ),
};

/**
 * Live preview of the tooltip playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {string} props.trigger - Demo-only text of the wrapped button.
 * @returns {JSX.Element} The tooltip wrapping a focusable trigger button.
 */
const TooltipPlayground = ({ trigger, ...tooltipProps }) => (
    <Tooltip {...tooltipProps}>
        <button type="button">{trigger}</button>
    </Tooltip>
);

export default TooltipPlayground;
