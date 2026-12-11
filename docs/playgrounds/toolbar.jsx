'use client';

// Importation des modules
import { useState } from 'react';
import HoverToolbar from '@/components/toolbar/HoverToolbar/HoverToolbar';
import { expandTool, resetZoomTool, tooltipTool } from '@/components/toolbar/tools';
import { DownloadIcon } from '@/components/icons';
import { expr } from '@/features/docs/utils/serializeJsx';
import { localizeText } from '@/features/docs/utils/localizeText';
import { useDocsLocale } from '@/features/docs/providers/DocsLocaleProvider';

// =================================================================
// PLAYGROUND — HoverToolbar
// =================================================================
// La seule prop qu'un intégrateur compose vraiment est `groups`, une liste de
// descripteurs : les trois molettes la façonnent (libellés visibles, groupe d'export,
// outil grisé). `toProps` écrit donc `groups` comme une expression, et l'aperçu la
// reconstruit depuis les mêmes molettes — avec l'état des deux outils à bascule, que le
// code généré déclare par `useState`.
//
// L'HÔTE FAIT PARTIE DU CODE. La barre n'apparaît qu'au survol d'un ancêtre portant
// `hover-toolbar-host`, positionné : `scaffold.wrap` l'écrit autour de l'élément.

const HOST_STYLE = {
    position: 'relative',
    minHeight: '9rem',
    display: 'grid',
    placeItems: 'center',
    border: '1px dashed hsl(var(--color-border))',
    borderRadius: 'var(--border-radius-lg)',
};

const INVITE = { fr: 'Survolez ce cadre', en: 'Hover this box' };

export const controls = {
    captions: { type: 'boolean', label: { fr: 'Libellés visibles', en: 'Visible captions' }, default: false, row: 0 },
    withExport: { type: 'boolean', label: { fr: "Groupe d'export", en: 'Export group' }, default: true, row: 0 },
    resetDisabled: { type: 'boolean', label: { fr: 'Réinitialisation grisée', en: 'Disabled reset' }, default: false, row: 0 },
    label: {
        type: 'text',
        label: { fr: 'Nom accessible', en: 'Accessible name' },
        default: { fr: 'Outils du graphique', en: 'Chart tools' },
        row: 1,
    },
};

/**
 * Writes the `groups` literal matching the demonstration knobs.
 *
 * @param {Object} knobs - Current demonstration knobs.
 * @returns {string} The JS source of the `groups` prop.
 */
const groupsCode = ({ captions, withExport, resetDisabled }) => {
    // Un libellé visible s'ajoute au descripteur : les fabriques n'en posent pas.
    const tool = (call, caption) => (captions ? `{ ...${call}, caption: '${caption}' }` : call);
    const lines = [
        '[',
        '  [',
        `    ${tool('tooltipTool({ active: tooltips, onClick: () => setTooltips(!tooltips) })', 'Info')},`,
        `    ${tool(`resetZoomTool({ onClick: () => {}${resetDisabled ? ', disabled: true' : ''} })`, 'Zoom')},`,
        '  ],',
        ...(withExport
            ? [
                `  [{ id: 'csv', icon: <DownloadIcon />, label: 'Exporter en CSV'${captions ? ", caption: 'CSV'" : ''}, onClick: () => {} }],`,
            ]
            : []),
        '  [expandTool({ expanded, onClick: () => setExpanded(!expanded) })],',
        ']',
    ];
    // Les lignes suivant la première sont alignées sur l'attribut JSX.
    return lines.join('\n  ');
};

export const scaffold = {
    component: 'HoverToolbar',
    imports: ({ withExport }) => [
        "import { useState } from 'react';",
        "import HoverToolbar from '@/components/toolbar/HoverToolbar/HoverToolbar';",
        "import { expandTool, resetZoomTool, tooltipTool } from '@/components/toolbar/tools';",
        ...(withExport ? ["import { DownloadIcon } from '@/components/icons';"] : []),
    ],
    dataCode: 'const [tooltips, setTooltips] = useState(true);\nconst [expanded, setExpanded] = useState(false);',
    omit: ['captions', 'withExport', 'resetDisabled'],
    always: ['label', 'groups'],
    wrap: (element, indent) => [
        '<div className="hover-toolbar-host" style={{ position: \'relative\', minHeight: \'9rem\' }}>',
        indent(element, 2),
        '</div>',
    ].join('\n'),
};

export const hint = {
    fr: (
        <>
            Survolez le cadre en pointillés, ou atteignez la barre avec <code>Tab</code>. Un
            séparateur apparaît entre deux groupes.
        </>
    ),
    en: (
        <>
            Hover the dashed box, or reach the toolbar with <code>Tab</code>. A separator appears
            between two groups.
        </>
    ),
};

/**
 * Maps the control values onto real `<HoverToolbar>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({ captions, withExport, resetDisabled, label }) => ({
    label,
    // La valeur rendue est reconstruite par l'aperçu, qui détient l'état des bascules.
    groups: expr(groupsCode({ captions, withExport, resetDisabled }), null),
    captions,
    withExport,
    resetDisabled,
});

/**
 * Language props of the preview, injected at render and absent from the generated code.
 *
 * @param {Object} context - Language of the documentation page (`locale`, `dictionary`,
 *   `formats`, `operationLabels`).
 * @returns {Object} The `chart` namespace, whose keys name the shared tools.
 */
export const i18n = ({ dictionary }) => ({ toolLabels: dictionary.chart });

/**
 * Live preview of the toolbar playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {string} props.label - Accessible name of the toolbar.
 * @param {boolean} props.captions - Demo-only knob adding visible captions.
 * @param {boolean} props.withExport - Demo-only knob adding the export group.
 * @param {boolean} props.resetDisabled - Demo-only knob greying the reset tool.
 * @param {Object} props.toolLabels - Tool wording in the page language (see `i18n`).
 * @returns {JSX.Element} A host box revealing the toolbar.
 */
const ToolbarPlayground = ({ label, captions, withExport, resetDisabled, toolLabels }) => {
    const { locale, defaultLocale } = useDocsLocale();
    const invite = localizeText(INVITE, locale, defaultLocale);
    const [tooltips, setTooltips] = useState(true);
    const [expanded, setExpanded] = useState(false);
    const tool = (spec, caption) => (captions ? { ...spec, caption } : spec);

    const groups = [
        [
            tool(tooltipTool({ active: tooltips, onClick: () => setTooltips(!tooltips), label: toolLabels.pointTooltip }), 'Info'),
            tool(resetZoomTool({ onClick: () => {}, disabled: resetDisabled, label: toolLabels.resetZoom }), 'Zoom'),
        ],
        withExport
            ? [tool({ id: 'csv', icon: <DownloadIcon />, label: 'Exporter en CSV', onClick: () => {} }, 'CSV')]
            : [],
        [expandTool({
            expanded,
            onClick: () => setExpanded(!expanded),
            expandLabel: toolLabels.expand,
            collapseLabel: toolLabels.collapse,
        })],
    ];

    return (
        <div className="hover-toolbar-host" style={HOST_STYLE}>
            <HoverToolbar groups={groups} label={label} />
            {/* La barre est masquée au repos : sans cette phrase, le cadre paraît vide. */}
            <span>{invite}</span>
        </div>
    );
};

export default ToolbarPlayground;
