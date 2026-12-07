'use client';

// Importation des modules
import Hero from '@/components/ui/Hero/Hero';

// =================================================================
// PLAYGROUND — Hero
// =================================================================
// `ctaText` et `showBackground` ne sont pas des props : `toProps` les traduit en
// `ctaButton` et `backgroundImage`, et ne les transmet pas.
//
// HAUTEUR. Le héro occupe la hauteur de la fenêtre. Le cadre la réduit par
// `--hero-min-height`, que le composant lit : le code généré n'en a pas besoin.

export const frame = { '--hero-min-height': '22rem' };

export const controls = {
    title: {
        type: 'text',
        label: { fr: 'Titre', en: 'Title' },
        default: { fr: "L'économie en un coup d'œil", en: 'The economy at a glance' },
        row: 0,
    },
    ctaText: {
        type: 'text',
        label: { fr: 'Texte du bouton', en: 'Button text' },
        default: { fr: 'Explorer', en: 'Explore' },
        row: 0,
    },
    description: {
        type: 'text',
        label: { fr: 'Description', en: 'Description' },
        default: {
            fr: 'Parcourez les séries, filtrez-les et comparez-les sur un même graphique.',
            en: 'Browse the series, filter them and compare them on one chart.',
        },
        row: 1,
    },
    showBackground: { type: 'boolean', label: { fr: 'Image de fond', en: 'Background image' }, default: true, row: 2 },
};

export const scaffold = {
    component: 'Hero',
    imports: ["import Hero from '@/components/ui/Hero/Hero';"],
    always: ['title', 'description', 'ctaButton', 'backgroundImage'],
};

export const hint = {
    fr: (
        <>
            Le cadre réduit la hauteur du héro avec <code>--hero-min-height</code>. Sans cette
            propriété, le héro occupe la hauteur de la fenêtre.
        </>
    ),
    en: (
        <>
            The frame shortens the hero with <code>--hero-min-height</code>. Without this property,
            the hero fills the height of the window.
        </>
    ),
};

/**
 * Maps the control values onto real `<Hero>` props.
 *
 * @param {Object} values - Current control values.
 * @returns {Object} Props handed to both the preview and the serializer.
 */
export const toProps = ({ title, ctaText, description, showBackground }) => ({
    title,
    description,
    ctaButton: { text: ctaText, link: '#explorer' },
    backgroundImage: showBackground ? '/images/hero/hero-background.svg' : undefined,
});

/**
 * Live preview of the hero playground.
 *
 * @param {Object} props - Props derived from the controls.
 * @returns {JSX.Element} The rendered hero.
 */
const HeroPlayground = (props) => <Hero {...props} />;

export default HeroPlayground;
