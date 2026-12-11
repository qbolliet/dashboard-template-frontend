// =================================================================
// D3 LOCALE — formateurs d3 de l'APPLICATION, liés au manifeste
// =================================================================
// Les définitions d3 et le cache vivent dans src/utils/locale/d3Locale.js, distribuable
// et sans configuration. Ce module en est l'entrée pour le code de l'application : il
// fixe le repli d'une langue inconnue à la langue par défaut du manifeste.
//
// Un composant ou une feature distribuable n'importe jamais ce module : il importe
// `@/utils/locale/d3Locale` et reçoit la langue en prop.

import { d3LocaleFor as d3LocaleForWithFallback } from '@/utils/locale/d3Locale';

import { DEFAULT_LOCALE } from './config';

/**
 * Builds the d3 formatters bound to a site locale.
 *
 * @param {string} [locale] - Site locale code, e.g. 'fr'.
 * @returns {{format: Function, formatPrefix: Function, timeFormat: Function,
 *   utcFormat: Function, siPrefixBillion: string}} Formatter factories for that locale,
 *   or for the site's default locale when the code is unknown.
 */
export const d3LocaleFor = (locale) => d3LocaleForWithFallback(locale, DEFAULT_LOCALE);
