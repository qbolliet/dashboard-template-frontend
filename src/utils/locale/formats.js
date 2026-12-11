// =================================================================
// FORMATS — conventions de nombre, de date et de tri par langue
// =================================================================
// Ce qu'une traduction NE couvre pas : `1 234,5` contre `1,234.5`, `31/12/2026` contre
// `12/31/2026`, la semaine qui commence lundi ou dimanche, l'espace avant le signe
// pourcent. Ces conventions ne sont pas des libellés — elles ne vivent donc pas dans les
// dictionnaires mais ici, et elles pilotent Intl comme d3.
//
// POURQUOI UNE TABLE UNIQUE : sans elle, le même écran afficherait `1 234,5` (Intl, via
// formatNumber, dans les StatCard et les tableaux) et `1,234.5` (d3-format, sur les axes
// de graphique), et `utcFormat('%b %Y')` imprimerait des mois ANGLAIS sous une interface
// française, d3 restant à son défaut en-US. Un seul point décide pour les deux moteurs.
//
// SANS CONFIGURATION : ce module vit dans src/utils/ pour être installable seul depuis le
// registry. Il ne lit donc pas `config/site.config.json` : une langue inconnue retombe sur
// la langue passée en second argument, ou à défaut sur `FALLBACK_LOCALE`. L'application
// passe par src/i18n/formats.js, qui fixe ce second argument à la langue par défaut du
// manifeste.
//
// SANS AUCUN IMPORT : scripts/check-i18n.js charge ce fichier tel quel dans Node pour
// vérifier que chaque langue de `site.locales` y a une entrée. Un import (alias `@/`,
// chemin sans extension) le rendrait illisible hors du bundler.
//
// AJOUTER UNE LANGUE : une entrée ici, plus les deux fichiers de locale d3 (voir
// ./d3Locale.js). Une langue du manifeste absente de cette table est signalée par
// `npm run check:i18n`.

/**
 * Locale code a distributed component falls back to when it gets no `locale`, or an
 * unknown one and no other fallback. English, like every component's `DEFAULT_LABELS`.
 *
 * @type {string}
 */
export const FALLBACK_LOCALE = 'en';

/**
 * @typedef {Object} LocaleFormats
 * @property {string} intlLocale - Full BCP 47 tag handed to `Intl.*` and to
 *   `String.prototype.localeCompare`. Distinct from the site locale code: the site
 *   serves `fr`, but `Intl` wants a region to pick a grouping separator.
 * @property {string} currency - ISO 4217 code used when a format spec asks for a
 *   currency without naming one.
 * @property {string} percentSuffix - What follows a percentage, separator included.
 *   French inserts a narrow no-break space, English nothing.
 * @property {string} dateMask - Human-readable date mask, shown as an input placeholder
 *   and used to build the parsing regex (see src/components/filter/utils/dateParse.js).
 * @property {string} dateOrder - Order of the mask's parts, as a permutation of
 *   'D', 'M' and 'Y'. This is what `parseDate` reads; the mask is only its display.
 * @property {number} firstDayOfWeek - 0 for Sunday, 1 for Monday. Drives the column
 *   order of the calendar grid.
 * @property {string} d3Locale - Name of the d3 locale files to install, shared by
 *   `d3-format/locale/*` and `d3-time-format/locale/*`.
 * @property {string} siPrefixBillion - The SI 'G' prefix of `d3-format` is rewritten to
 *   this. English says "B" for billion; French keeps the SI "G".
 */

/**
 * Formatting conventions per locale.
 *
 * @type {Object<string, LocaleFormats>}
 */
export const FORMATS = {
    fr: {
        intlLocale: 'fr-FR',
        currency: 'EUR',
        // U+202F, espace fine insécable : la typographie française l'impose avant le
        // signe pourcent. Une espace ordinaire y autoriserait un retour à la ligne.
        percentSuffix: ' %',
        dateMask: 'JJ/MM/AAAA',
        dateOrder: 'DMY',
        firstDayOfWeek: 1,
        d3Locale: 'fr-FR',
        siPrefixBillion: 'G',
    },
    en: {
        intlLocale: 'en-US',
        currency: 'USD',
        percentSuffix: '%',
        dateMask: 'MM/DD/YYYY',
        dateOrder: 'MDY',
        firstDayOfWeek: 0,
        d3Locale: 'en-US',
        siPrefixBillion: 'B',
    },
};

/**
 * Reads the formatting conventions of a locale.
 *
 * @param {string} [locale] - Site locale code.
 * @param {string} [fallbackLocale=FALLBACK_LOCALE] - Locale used when `locale` is
 *   missing or has no entry in {@link FORMATS}. The application passes the site's
 *   default locale.
 * @returns {LocaleFormats} The conventions — never `undefined`, so no caller has to
 *   guard.
 */
export const formatsFor = (locale, fallbackLocale = FALLBACK_LOCALE) =>
    FORMATS[locale] ?? FORMATS[fallbackLocale] ?? FORMATS[FALLBACK_LOCALE];

/**
 * Reads the full Intl tag of a locale.
 *
 * Shorthand for the overwhelmingly common case, worth its own export because it is what
 * every `Intl.NumberFormat` / `Intl.DateTimeFormat` / `localeCompare` call needs.
 *
 * @param {string} [locale] - Site locale code.
 * @param {string} [fallbackLocale=FALLBACK_LOCALE] - Same as {@link formatsFor}.
 * @returns {string} e.g. 'fr-FR'.
 */
export const intlLocaleFor = (locale, fallbackLocale) =>
    formatsFor(locale, fallbackLocale).intlLocale;
