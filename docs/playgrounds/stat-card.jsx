'use client';

// Importation des modules
import { StatCard } from '@/components/ui';
import { UsersIcon } from '@/components/icons';
import { expr } from '@/features/docs/utils/serializeJsx';

// =================================================================
// PLAYGROUND — StatCard
// =================================================================
// UNE CARTE, PAS LA GRILLE : le playground pilote UNE carte, pas la
// grille. `perRow` est une prop de <CardGrid>, pas de <StatCard> — la faire figurer ici
// produirait un code généré qui ne compile pas. La disposition en grille est un cas
// d'usage figé, et elle a déjà ses exemples de registry (`stat-card-grid`,
// `stat-card-auto-grid`) : ce que pilote un contrôle va au playground, une combinaison
// figée va à un exemple.
//
// `showIcon` et `showBadge` sont des molettes : ce qu'elles montrent, ce n'est pas un
// booléen mais la PRÉSENCE des props `icon` et `badge`. `toProps` les traduit donc en
// valeur ou en undefined — et `undefined` est omis par le sérialiseur, ce qui fait
// disparaître la prop du code, exactement comme dans un vrai fichier. L'import de
// l'icône suit le même chemin (`imports` en fonction) : sans icône, le code généré
// n'importe rien d'inutile.
//
// LANGUE : libellés et textes de démonstration en `{ fr, en }` (résolus par
// ComponentPlayground pour la langue de la page). Les textes affichés DANS la carte
// (titre, pied) sont des contrôles `text` et non des constantes de `toProps` : seuls les
// défauts de contrôle sont traduits, et une constante resterait en français sur /en/….

const BADGE = { value: '+12,5 %', direction: 'up' };

// Une carte étirée sur toute la colonne ne se lit plus comme une carte : le rendu garde la
// largeur d'une cellule de grille (≈ 380 px), centrée dans le cadre.
export const frame = {
    '--docs-demo-content-width': 'min(100%, 24rem)',
    '--docs-demo-content-align': 'center',
};

export const controls = {
    compact: { type: 'boolean', label: { fr: 'Densité compacte', en: 'Compact density' }, default: false, row: 0 },
    showIcon: { type: 'boolean', label: { fr: 'Icône', en: 'Icon' }, default: true, row: 0 },
    showBadge: { type: 'boolean', label: { fr: "Pilule d'évolution", en: 'Trend pill' }, default: true, row: 0 },
    accent: { type: 'boolean', label: { fr: "Barre d'accent", en: 'Accent bar' }, default: false, row: 0 },
    tone: {
        type: 'select',
        options: ['primary', 'positive', 'warning', 'negative'],
        label: { fr: 'Teinte (accent)', en: 'Tone (accent)' },
        default: 'primary',
        row: 1,
    },
    iconTone: {
        type: 'select',
        options: ['primary', 'positive', 'warning', 'neutral'],
        label: { fr: 'Teinte icône', en: 'Icon tone' },
        default: 'primary',
        row: 1,
    },
    title: {
        type: 'text',
        label: { fr: 'Titre', en: 'Title' },
        default: { fr: "Chiffre d'affaires", en: 'Revenue' },
        row: 2,
    },
    value: {
        type: 'number',
        label: { fr: 'Valeur', en: 'Value' },
        min: 0,
        max: 5000000,
        step: 1000,
        default: 1250000,
        row: 2,
    },
    decimals: {
        type: 'number',
        label: { fr: 'Décimales', en: 'Decimals' },
        min: 0,
        max: 4,
        step: 1,
        default: 2,
        row: 2,
    },
    footerTitle: {
        type: 'text',
        label: { fr: 'Pied : titre', en: 'Footer title' },
        default: { fr: 'En hausse ce mois-ci', en: 'Up this month' },
        row: 3,
    },
    footerNote: {
        type: 'text',
        label: { fr: 'Pied : note', en: 'Footer note' },
        default: { fr: 'vs. 1,11 M€ le mois dernier', en: 'vs. €1.11M last month' },
        row: 3,
    },
};

export const scaffold = {
    component: 'StatCard',
    // Fonction : l'import de l'icône n'apparaît que si la carte en affiche une.
    imports: ({ icon }) => [
        "import { StatCard } from '@/components/ui';",
        ...(icon ? ["import { UsersIcon } from '@/components/icons';"] : []),
    ],
    // Constantes introduites par toProps, ou textes qu'un lecteur s'attend à retrouver :
    // à leur défaut, la règle 1 les supprimerait, et l'extrait cesserait de reproduire
    // l'aperçu.
    always: ['title', 'value', 'icon', 'badge', 'format', 'footerTitle', 'footerNote'],
};

export const hint = {
    fr: (
        <>
            Décocher <code>Icône</code> ou <code>Pilule d&apos;évolution</code> ne passe pas un
            booléen : cela retire la prop <code>icon</code> ou <code>badge</code>, et sa ligne
            disparaît du code. <code>Teinte (accent)</code> n&apos;a d&apos;effet qu&apos;avec la
            barre d&apos;accent.
        </>
    ),
    en: (
        <>
            Unchecking <code>Icon</code> or <code>Trend pill</code> does not pass a boolean: it
            removes the <code>icon</code> or <code>badge</code> prop, and its line leaves the
            code. <code>Tone (accent)</code> only shows with the accent bar.
        </>
    ),
};

/**
 * Maps the control values onto real `<StatCard>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({
    compact, showIcon, showBadge, accent, title, value, tone, iconTone, decimals, footerTitle, footerNote,
}) => ({
    title,
    value,
    // expr() : dans le code il faut lire `<UsersIcon />`, mais l'aperçu a besoin de
    // l'élément React lui-même.
    icon: showIcon ? expr('<UsersIcon />', <UsersIcon />) : undefined,
    iconTone: showIcon ? iconTone : undefined,
    badge: showBadge ? expr("{ value: '+12,5 %', direction: 'up' }", BADGE) : undefined,
    format: { style: 'currency', currency: 'EUR', compact: true, maxDecimals: decimals },
    // Un champ vidé retire la ligne du pied, comme dans un vrai fichier.
    footerTitle: footerTitle || undefined,
    footerNote: footerNote || undefined,
    compact,
    accent,
    tone,
});

/**
 * Language props of the preview, injected at render and absent from the generated code.
 *
 * @param {Object} context - Language of the documentation page (`locale`, `dictionary`,
 *   `formats`, `operationLabels`).
 * @returns {Object} The `summaryLabel` of `<StatCard>`, and the Intl tag of the numbers.
 */
export const i18n = ({ dictionary, formats }) => ({
    summaryLabel: dictionary.statCard.summary,
    intlLocale: formats.intlLocale,
});

/**
 * Live preview of the stat-card playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @returns {JSX.Element} The rendered card.
 */
const StatCardPlayground = ({ intlLocale, format, ...props }) => (
    // Une spécification de format reçoit la langue de la page ; une fonction reste telle quelle.
    <StatCard {...props} format={format && typeof format === 'object' ? { locale: intlLocale, ...format } : format} />
);

export default StatCardPlayground;
