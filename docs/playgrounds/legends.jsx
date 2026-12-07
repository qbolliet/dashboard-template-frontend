'use client';

// Importation des modules
import { useState } from 'react';
import ChannelLegend from '@/components/legend/ChannelLegend/ChannelLegend';
import { PALETTE } from '@/utils/encoding/scales';
import { expr } from '@/features/docs/utils/serializeJsx';

// =================================================================
// PLAYGROUND — ChannelLegend
// =================================================================
// `withStyle` et `withMarker` sont des molettes de démonstration : elles ajoutent un
// groupe à `groups`. `toProps` écrit donc cette prop comme une expression, que l'aperçu
// reconstruit depuis les mêmes molettes.
//
// Le survol est un état du parent (`hovered` / `onHover`) : le code généré le déclare.

// Un groupe par canal. `value` est rendu, `code` est écrit : les deux côtés sont voisins
// pour qu'ils ne divergent pas.
const COLOR_GROUP = {
    code: `{
      channel: 'color',
      label: 'Pays',
      items: [
        { key: 'France', color: PALETTE[0] },
        { key: 'Allemagne', color: PALETTE[1] },
        { key: 'Italie', color: PALETTE[2] },
      ],
    },`,
    value: {
        channel: 'color',
        label: 'Pays',
        items: [
            { key: 'France', color: PALETTE[0] },
            { key: 'Allemagne', color: PALETTE[1] },
            { key: 'Italie', color: PALETTE[2] },
        ],
    },
};

const STYLE_GROUP = {
    code: `{
      channel: 'style',
      label: 'Série',
      items: [
        { key: 'Observé', color: 'currentColor', dash: null, hatch: null },
        { key: 'Prévision', color: 'currentColor', dash: '6 4', hatch: 'diag' },
      ],
    },`,
    value: {
        channel: 'style',
        label: 'Série',
        items: [
            { key: 'Observé', color: 'currentColor', dash: null, hatch: null },
            { key: 'Prévision', color: 'currentColor', dash: '6 4', hatch: 'diag' },
        ],
    },
};

const MARKER_GROUP = {
    code: `{
      channel: 'marker',
      label: 'Source',
      items: [
        { key: 'Comptes nationaux', color: 'currentColor', marker: 'circle' },
        { key: 'Enquête', color: 'currentColor', marker: 'triangle' },
      ],
    },`,
    value: {
        channel: 'marker',
        label: 'Source',
        items: [
            { key: 'Comptes nationaux', color: 'currentColor', marker: 'circle' },
            { key: 'Enquête', color: 'currentColor', marker: 'triangle' },
        ],
    },
};

/**
 * Lists the groups switched on by the demonstration knobs.
 *
 * @param {Object} knobs - Current demonstration knobs.
 * @returns {Array<{code: string, value: Object}>} The active groups.
 */
const activeGroups = ({ withStyle, withMarker }) => [
    COLOR_GROUP,
    ...(withStyle ? [STYLE_GROUP] : []),
    ...(withMarker ? [MARKER_GROUP] : []),
];

// La légende garde la largeur de son contenu, centrée dans le cadre.
export const frame = { '--docs-demo-content-align': 'center' };

export const controls = {
    layout: {
        type: 'radio',
        options: ['vertical', 'horizontal'],
        labels: {
            vertical: { fr: 'Verticale', en: 'Vertical' },
            horizontal: { fr: 'Horizontale', en: 'Horizontal' },
        },
        label: { fr: 'Disposition', en: 'Layout' },
        default: 'vertical',
        row: 0,
    },
    styleGlyph: {
        type: 'radio',
        options: ['dash', 'hatch'],
        labels: {
            dash: { fr: 'Pointillés', en: 'Dashes' },
            hatch: { fr: 'Hachures', en: 'Hatches' },
        },
        label: { fr: 'Glyphe de style', en: 'Style glyph' },
        default: 'dash',
        row: 0,
    },
    withStyle: { type: 'boolean', label: { fr: 'Canal « style »', en: 'Style channel' }, default: true, row: 1 },
    withMarker: { type: 'boolean', label: { fr: 'Canal « marqueur »', en: 'Marker channel' }, default: false, row: 1 },
};

export const scaffold = {
    component: 'ChannelLegend',
    imports: [
        "import { useState } from 'react';",
        "import ChannelLegend from '@/components/legend/ChannelLegend/ChannelLegend';",
        "import { PALETTE } from '@/utils/encoding/scales';",
    ],
    dataCode: 'const [hovered, setHovered] = useState(null);',
    omit: ['withStyle', 'withMarker'],
    always: ['groups', 'hovered', 'onHover'],
};

export const hint = {
    fr: (
        <>
            Survolez une entrée : les autres entrées de la légende s&apos;estompent.{' '}
            <code>Glyphe de style</code> pilote la prop <code>styleGlyph</code> du canal « style ».
        </>
    ),
    en: (
        <>
            Hover an entry: the other entries of the legend fade. <code>Style glyph</code> drives
            the <code>styleGlyph</code> prop of the style channel.
        </>
    ),
};

/**
 * Maps the control values onto real `<ChannelLegend>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({ layout, styleGlyph, withStyle, withMarker }) => ({
    groups: expr(
        `[\n    ${activeGroups({ withStyle, withMarker }).map((group) => group.code).join('\n    ')}\n  ]`,
        activeGroups({ withStyle, withMarker }).map((group) => group.value),
    ),
    hovered: expr('hovered', null),
    onHover: expr('setHovered', null),
    layout,
    styleGlyph,
    withStyle,
    withMarker,
});

/**
 * Live preview of the legends playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {Array<Object>} props.groups - Legend groups.
 * @param {'vertical'|'horizontal'} props.layout - Group layout direction.
 * @param {'dash'|'hatch'} props.styleGlyph - Glyph of the style channel.
 * @returns {JSX.Element} The legend, holding its hover state.
 */
const LegendsPlayground = ({ groups, layout, styleGlyph }) => {
    const [hovered, setHovered] = useState(null);

    return (
        <ChannelLegend
            groups={groups}
            hovered={hovered}
            onHover={setHovered}
            layout={layout}
            styleGlyph={styleGlyph} />
    );
};

export default LegendsPlayground;
