'use client';

// Importation des modules
import { Chart, ChartsFeatures as F } from '@/features/chart';
import { makeLineByHue, makeLineCI, makeLineForecast } from '@/features/chart/sources/demoData';
import { expr } from '@/features/docs/utils/serializeJsx';

// =================================================================
// PLAYGROUND — Chart
// =================================================================
// PORTÉE — UNE INSTANCE. Un playground répond à « que fait cette prop », au singulier : il
// pilote donc une seule série temporelle, la plus riche en canaux. Les autres tracés
// (barres, heatmap, violon, densité, multi-jeux, API) sont des cas d'usage figés, montrés
// par les exemples de registry `chart-*`.
//
// C'EST LE SCHÉMA QUI JUSTIFIE `toProps`. Aucun de ces contrôles n'est une prop de
// <Chart> : `nHue` découpe la liste des canaux, et tous les autres construisent les
// DESCRIPTEURS de la barre d'outils. Sans étape de dérivation, le code généré décrirait
// des props qui n'existent pas.

// Jeux de démonstration construits une fois (générateurs à graine fixe), au niveau
// module : ils ne dépendent d'aucun contrôle.
const LINE_BY_HUE = makeLineByHue();
const LINE_CI = {};
const LINE_FORECAST = {};
const LINE_FORECAST_CI = {};
for (const level of [0, 1, 2, 3]) {
    LINE_CI[level] = makeLineCI(LINE_BY_HUE[level]);
    LINE_FORECAST[level] = makeLineForecast(LINE_BY_HUE[level]);
    LINE_FORECAST_CI[level] = makeLineCI(LINE_FORECAST[level]);
}

const CI_BOUNDS = { below: ['lo1', 'lo2'], above: ['hi1', 'hi2'] };
const HUE_COLUMNS = ['Country', 'CrossVal', 'Model'];

export const controls = {
    nHue: {
        type: 'radio',
        options: [0, 1, 2, 3],
        label: { fr: 'Canaux hue', en: 'Hue channels' },
        default: 2,
        row: 0,
    },
    fill: {
        type: 'radio',
        options: ['none', 'line', 'fill'],
        labels: {
            none: { fr: 'Aucun', en: 'None' },
            line: { fr: 'Ligne', en: 'Line' },
            fill: { fr: 'Plein', en: 'Filled' },
        },
        label: { fr: 'Remplissage', en: 'Fill' },
        default: 'line',
        row: 0,
    },
    stack: {
        type: 'select',
        options: ['none', 'color', 'style', 'marker', 'all'],
        labels: {
            none: { fr: 'Aucun', en: 'None' },
            color: { fr: 'Couleur', en: 'Color' },
            style: { fr: 'Style', en: 'Style' },
            marker: { fr: 'Marqueur', en: 'Marker' },
            all: { fr: 'Toutes', en: 'All' },
        },
        label: { fr: 'Empilage', en: 'Stacking' },
        default: 'none',
        row: 0,
    },
    ciFill: {
        type: 'radio',
        options: ['fill', 'line', 'none'],
        labels: {
            fill: { fr: 'Aire', en: 'Area' },
            line: { fr: 'Ligne/barres', en: 'Line/bars' },
            none: { fr: 'Moustaches', en: 'Whiskers' },
        },
        label: { fr: 'Intervalles de confiance', en: 'Confidence intervals' },
        default: 'line',
        row: 1,
    },
    baSide: {
        type: 'radio',
        options: ['before', 'after'],
        labels: {
            before: { fr: 'Avant', en: 'Before' },
            after: { fr: 'Après', en: 'After' },
        },
        label: { fr: 'Projection', en: 'Projection' },
        default: 'after',
        row: 1,
    },
    baReplace: { type: 'boolean', label: { fr: 'Remplacer la série', en: 'Replace the series' }, default: false, row: 1 },
    draggable: { type: 'boolean', label: { fr: 'Barres déplaçables', en: 'Draggable bars' }, default: true, row: 1 },

    projName: {
        type: 'text',
        label: { fr: 'Nom projection', en: 'Projection name' },
        placeholder: { fr: 'Projection', en: 'Projection' },
        default: { fr: 'Projection', en: 'Projection' },
        row: 2,
    },
    projColor: { type: 'color', label: { fr: 'Couleur projection', en: 'Projection color' }, default: '#BD2D28', row: 2 },
    projDash: {
        type: 'select',
        options: ['6 4', '2 3', '10 4 2 4'],
        labels: {
            '6 4': { fr: 'Tirets', en: 'Dashes' },
            '2 3': { fr: 'Pointillés', en: 'Dots' },
            '10 4 2 4': { fr: 'Mixte', en: 'Dash-dot' },
        },
        label: { fr: 'Trait projection', en: 'Projection stroke' },
        default: '6 4',
        row: 2,
    },

    normName: { type: 'text', label: { fr: 'Nom normalisation', en: 'Normalization name' }, placeholder: '100', default: '100', row: 3 },
    normColor: { type: 'color', label: { fr: 'Couleur normalisation', en: 'Normalization color' }, default: '#7C4DBE', row: 3 },
    normDash: {
        type: 'select',
        options: ['', '5 4', '2 3'],
        labels: {
            '': { fr: 'Plein', en: 'Solid' },
            '5 4': { fr: 'Tirets', en: 'Dashes' },
            '2 3': { fr: 'Pointillés', en: 'Dots' },
        },
        label: { fr: 'Trait normalisation', en: 'Normalization stroke' },
        default: '5 4',
        row: 3,
    },

    tickDensity: {
        type: 'radio',
        options: ['sparse', 'normal', 'dense'],
        labels: {
            sparse: { fr: 'Peu', en: 'Sparse' },
            normal: { fr: 'Normal', en: 'Normal' },
            dense: { fr: 'Dense', en: 'Dense' },
        },
        label: { fr: 'Densité de ticks', en: 'Tick density' },
        default: 'normal',
        row: 4,
    },
    overlap: {
        type: 'select',
        options: ['auto', 'rotate', 'multiline', 'skip'],
        labels: {
            auto: { fr: 'Auto', en: 'Auto' },
            rotate: { fr: 'Rotation 45°', en: '45° rotation' },
            multiline: { fr: 'Multi-ligne', en: 'Multiline' },
            skip: { fr: 'Saut', en: 'Skip' },
        },
        label: { fr: 'Anti-chevauchement', en: 'Overlap handling' },
        default: 'auto',
        row: 4,
    },
    // Texte affiché DANS le graphique : un contrôle `text` à défaut `{ fr, en }`, seul
    // moyen pour qu'il suive la langue de la page (les constantes de `toProps` ne sont
    // pas traduites).
    title: {
        type: 'text',
        label: { fr: 'Titre', en: 'Title' },
        default: { fr: 'PIB mensuel — Pays × Entraînement × Modèle', en: 'Monthly GDP — Country × Training × Model' },
        row: 5,
    },
};

export const scaffold = {
    component: 'Chart',
    imports: [
        "import { Chart, ChartsFeatures as F } from '@/features/chart';",
        "import { makeLineByHue, makeLineCI, makeLineForecast } from '@/features/chart/sources/demoData';",
    ],
    data: 'rows',
    // nHue choisit le JEU DE DONNÉES rendu ; ce n'est pas une prop de <Chart>.
    omit: ['nHue'],
    dataCode: `const rows = makeLineByHue()[2];
const ci = makeLineCI(rows);
const forecast = makeLineForecast(rows);`,
    always: ['x', 'y', 'hue', 'format', 'labels', 'title', 'toolbar', 'defaults', 'height'],
};

export const hint = {
    fr: (
        <>
            Survolez le graphique pour afficher sa barre d&apos;outils, réduite aux outils que
            le tracé accepte. Ces contrôles ne pilotent pas des props : ils construisent les
            descripteurs passés à <code>toolbar</code>, que le code généré montre tels quels.
        </>
    ),
    en: (
        <>
            Hover the chart to show its toolbar, which only holds the tools the plot accepts.
            These controls do not drive props: they build the descriptors passed to{' '}
            <code>toolbar</code>, which the generated code shows as is.
        </>
    ),
};

/**
 * Maps the control values onto real `<Chart>` props.
 *
 * The toolbar descriptors are tagged with `expr()`: their runtime form is a function of
 * the `chart` labels returning the factory results, which would serialize to unreadable
 * object literals, while the code to write is the factory call itself. The preview calls
 * it with the labels of the page language.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = (values) => {
    const {
        nHue, fill, stack, ciFill, baSide, baReplace, draggable,
        projName, projColor, projDash, normName, normColor, normDash,
        tickDensity, overlap, title,
    } = values;

    // Fonction des libellés de l'espace `chart` : l'aperçu l'appelle avec ceux de la langue
    // de la page (cf. ChartPlayground). Le code généré, lui, garde les libellés par défaut
    // des outils, comme le ferait un site qui ne les traduit pas.
    const toolbarValue = (chartLabels) => [
        F.confidenceInterval({
            data: LINE_CI[nHue], ...CI_BOUNDS, fill: ciFill,
            label: chartLabels?.confidenceIntervals,
            labels: { legend: chartLabels?.interval, bands: ['68 %', '95 %'] },
        }),
        F.beforeAfter({
            data: LINE_FORECAST[nHue], value: new Date(2023, 4, 1), side: baSide,
            draggable, replace: baReplace,
            label: projName, color: projColor, dash: projDash, labels: { legend: projName },
            ci: { data: LINE_FORECAST_CI[nHue], ...CI_BOUNDS },
        }),
        F.normalize({
            value: new Date(2020, 0, 1), draggable,
            color: normColor, dash: normDash || undefined, label: normName,
        }),
        F.zoom({ label: chartLabels?.wheelZoom }),
        F.minimaps({ label: chartLabels?.showMinimaps }),
    ];

    const toolbarCode = `[
    F.confidenceInterval({
      data: ci, below: ['lo1', 'lo2'], above: ['hi1', 'hi2'], fill: '${ciFill}',
      labels: { bands: ['68 %', '95 %'] },
    }),
    F.beforeAfter({
      data: forecast, value: new Date(2023, 4, 1), side: '${baSide}',
      draggable: ${draggable}, replace: ${baReplace},
      label: '${projName}', color: '${projColor}', dash: '${projDash}',
    }),
    F.normalize({
      value: new Date(2020, 0, 1), draggable: ${draggable},
      color: '${normColor}',${normDash ? ` dash: '${normDash}',` : ''} label: '${normName}',
    }),
    F.zoom(),
    F.minimaps(),
  ]`;

    return {
        x: 'Date',
        y: 'PIB',
        hue: HUE_COLUMNS.slice(0, nHue),
        fill,
        stack,
        format: { x: '%Y-%m', y: '.3~f' },
        tickDensity,
        overlap,
        labels: { x: 'Date', y: 'PIB (indice 2020 = 100)', color: 'Pays', style: 'Entraînement', marker: 'Modèle' },
        title,
        toolbar: expr(toolbarCode, toolbarValue),
        defaults: { confidence: true },
        height: 460,
        // Molette : sert à choisir le jeu de données rendu, pas à alimenter une prop.
        nHue,
    };
};

/**
 * Language props of the preview, injected at render and absent from the generated code.
 *
 * @param {Object} context - Language of the documentation page.
 * @param {string} context.locale - Page locale, for the number and date formats.
 * @param {Object} context.dictionary - Component namespaces of the page's dictionary.
 * @returns {Object} The `locale` and `uiLabels` props of `<Chart>`.
 */
export const i18n = ({ locale, dictionary }) => ({ locale, uiLabels: dictionary.chart });

/**
 * Live preview of the chart playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @param {number} props.nHue - Demo-only knob picking the matching dataset.
 * @param {Function} props.toolbar - Builds the toolbar from the `chart` labels.
 * @param {Object} props.uiLabels - Interface wording, also used for the tool labels.
 * @returns {JSX.Element} The rendered chart.
 */
const ChartPlayground = ({ nHue, toolbar, uiLabels, ...chartProps }) => (
    <Chart data={LINE_BY_HUE[nHue]} {...chartProps} uiLabels={uiLabels} toolbar={toolbar(uiLabels)} />
);

export default ChartPlayground;
