// Configuration data loader for home page
import { resolveLocalized } from '@/utils/i18n/resolveLocalized';
import { localizePath } from '@/utils/i18n/localePath';

// =================================================================
// HOME CONFIG — lecture du contenu rédigé de la page d'accueil
// =================================================================
// Le contenu (config/content/home.json sur le site) n'est pas importé ici : la route le
// lit et le passe au gabarit, qui le transmet à ces fonctions. Le gabarit, distribué par
// le registry, n'embarque donc aucun fichier de configuration.
//
// Tout champ de texte de config/content/home.json accepte soit une chaîne
// (identique dans toutes les langues), soit un objet `{ fr, en }`. C'est ce loader qui
// aplatit la forme, et lui seul : `HomePage` et les composants qu'il assemble
// (`Hero`, `LinkCardsSection`) continuent de recevoir des chaînes et n'ont rien appris
// de l'internationalisation.
//
// Ce qui n'est pas traduit, et ne doit pas l'être : `image`, `id`, `cardsPerRow`.
//
// Les `link` ne sont pas traduits non plus, mais ils sont PRÉFIXÉS : dans home.json ils
// s'écrivent comme les chemins du manifeste (`/comptabilite-nationale/france/pib`), sans
// langue, et `localizePath` (src/utils/i18n/localePath.js) ajoute `/${locale}` — le même
// préfixe que celui qu'applique resolveNavigationTree à l'arbre (cf.
// src/app/(site)/[locale]/layout.site.jsx). Un lien ne peut donc pas pointer vers la
// mauvaise langue, et validate:config vérifie qu'il désigne un nœud existant.

/**
 * Resolves the localized fields of every card.
 *
 * @param {Object} content - Home page content, as in config/content/home.json.
 * @param {string} locale - Site locale code.
 * @param {string} defaultLocale - Site's default locale, standing in for a missing translation.
 * @returns {Array<Object>} The cards, with plain-string title and description.
 */
const resolveCards = (content, locale, defaultLocale) =>
  content.cards.map((card) => ({
    ...card,
    link: localizePath(card.link, locale),
    title: resolveLocalized(card.title, locale, defaultLocale),
    description: resolveLocalized(card.description, locale, defaultLocale),
  }));

/**
 * Resolves the localized fields of the cards section header.
 *
 * @param {Object} content - Home page content, as in config/content/home.json.
 * @param {string} locale - Site locale code.
 * @param {string} defaultLocale - Site's default locale, standing in for a missing translation.
 * @returns {Object} The section config, with plain-string title and description.
 */
const resolveCardsSection = (content, locale, defaultLocale) => ({
  ...content.cardsSection,
  title: resolveLocalized(content.cardsSection.title, locale, defaultLocale),
  description: resolveLocalized(content.cardsSection.description, locale, defaultLocale),
});

/**
 * Get home page configuration data, resolved for a locale.
 *
 * @param {Object} content - Home page content, as in config/content/home.json.
 * @param {string} locale - Site locale code.
 * @param {string} defaultLocale - Site's default locale, standing in for a missing
 *   translation. The page template receives it from the catch-all route.
 * @returns {Object} Home page data including hero and cards sections, every text field
 *   collapsed to a plain string.
 */
export const getHomeConfig = (content, locale, defaultLocale) => ({
  hero: getHeroConfig(content, locale, defaultLocale),
  cards: resolveCards(content, locale, defaultLocale),
  cardsSection: resolveCardsSection(content, locale, defaultLocale),
});

/**
 * Get hero section data, resolved for a locale.
 *
 * @param {Object} content - Home page content, as in config/content/home.json.
 * @param {string} locale - Site locale code.
 * @param {string} defaultLocale - Site's default locale, standing in for a missing
 *   translation. The page template receives it from the catch-all route.
 * @returns {Object} Hero section configuration.
 */
export const getHeroConfig = (content, locale, defaultLocale) => ({
  ...content.hero,
  title: resolveLocalized(content.hero.title, locale, defaultLocale),
  description: resolveLocalized(content.hero.description, locale, defaultLocale),
  ctaButton: {
    ...content.hero.ctaButton,
    link: localizePath(content.hero.ctaButton.link, locale),
    text: resolveLocalized(content.hero.ctaButton.text, locale, defaultLocale),
  },
});

/**
 * Get cards data and configuration, resolved for a locale.
 *
 * @param {Object} content - Home page content, as in config/content/home.json.
 * @param {string} locale - Site locale code.
 * @param {string} defaultLocale - Site's default locale, standing in for a missing
 *   translation. The page template receives it from the catch-all route.
 * @returns {Object} Cards section data and configuration.
 */
export const getCardsConfig = (content, locale, defaultLocale) => ({
  cards: resolveCards(content, locale, defaultLocale),
  ...resolveCardsSection(content, locale, defaultLocale),
});
