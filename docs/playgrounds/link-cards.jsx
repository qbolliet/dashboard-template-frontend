'use client';

// Importation des modules
import LinkCardsSection from '@/components/ui/LinkCardsSection/LinkCardsSection';

// =================================================================
// PLAYGROUND — LinkCardsSection
// =================================================================
// `compact` est une molette de démonstration : la densité resserrée n'est pas une prop
// mais la classe `link-cards-section--compact`, passée par `className`. `toProps` la
// traduit et ne transmet pas la molette.
//
// Les cartes sont une constante, partagée par l'aperçu et le code (`dataCode`) : leurs
// liens sont des ancres, pour qu'un clic dans l'aperçu ne quitte pas la page.

const CARDS = [
    {
        id: 'pib',
        image: '/images/cards/data-visualization.svg',
        title: 'Produit intérieur brut',
        description: "Suivez l'évolution de la richesse produite, trimestre après trimestre.",
        link: '#pib',
    },
    {
        id: 'consommation',
        image: '/images/cards/geometric-pattern.svg',
        title: 'Consommation des ménages',
        description: 'Mesurez la demande intérieure et son rythme.',
        link: '#consommation',
    },
    {
        id: 'depenses',
        image: '/images/cards/network-nodes.svg',
        title: 'Dépenses publiques',
        description: "Voyez où va l'argent public, année après année.",
        link: '#depenses',
    },
];

// Les mêmes cartes, écrites comme on les taperait.
const CARDS_CODE = `const cards = [
${CARDS.map((card) => `  {
    id: '${card.id}',
    image: '${card.image}',
    title: '${card.title.replace(/'/g, "\\'")}',
    description: '${card.description.replace(/'/g, "\\'")}',
    link: '${card.link}',
  },`).join('\n')}
];`;

export const controls = {
    cardsPerRow: {
        type: 'radio',
        options: [1, 2, 3, 4],
        label: { fr: 'Cartes par ligne', en: 'Cards per row' },
        default: 3,
        row: 0,
    },
    compact: { type: 'boolean', label: { fr: 'Espacement resserré', en: 'Compact spacing' }, default: false, row: 0 },
    title: {
        type: 'text',
        label: { fr: 'Titre', en: 'Title' },
        default: { fr: 'Par où commencer ?', en: 'Where to start?' },
        row: 1,
    },
    description: {
        type: 'text',
        label: { fr: 'Description', en: 'Description' },
        default: { fr: 'Les indicateurs les plus consultés.', en: 'The most viewed indicators.' },
        row: 1,
    },
};

export const scaffold = {
    component: 'LinkCardsSection',
    imports: ["import LinkCardsSection from '@/components/ui/LinkCardsSection/LinkCardsSection';"],
    data: 'cards',
    dataProp: 'cards',
    dataCode: CARDS_CODE,
    always: ['title', 'description'],
};

export const hint = {
    fr: (
        <>
            Les images viennent de <code>public/images/cards/</code>. Le nombre de cartes par ligne
            vaut pour les grands écrans : la grille passe à deux colonnes puis à une.
        </>
    ),
    en: (
        <>
            The images come from <code>public/images/cards/</code>. The number of cards per row
            applies to wide screens: the grid drops to two columns, then one.
        </>
    ),
};

/**
 * Maps the control values onto real `<LinkCardsSection>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({ cardsPerRow, compact, title, description }) => ({
    cardsPerRow,
    // Un champ vidé retire la prop, comme dans un vrai fichier.
    title: title || undefined,
    description: description || undefined,
    className: compact ? 'link-cards-section--compact' : undefined,
});

/**
 * Live preview of the link-cards playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @returns {JSX.Element} The rendered section.
 */
const LinkCardsPlayground = (props) => <LinkCardsSection cards={CARDS} {...props} />;

export default LinkCardsPlayground;
