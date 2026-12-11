// =================================================================
// FORMATS — conventions de format de l'APPLICATION, liées au manifeste
// =================================================================
// La table FORMATS et sa logique vivent dans src/utils/locale/formats.js, distribuable
// et sans configuration. Ce module en est l'entrée pour le code de l'application
// (src/app/, scripts, exemples) : il fixe le repli d'une langue inconnue à la langue
// par défaut du manifeste. Aucune seconde table : FORMATS est réexportée telle quelle.
//
// Un composant ou une feature distribuable n'importe jamais ce module : il importe
// `@/utils/locale/formats` et reçoit la langue en prop.

import {
    FORMATS,
    formatsFor as formatsForWithFallback,
} from '@/utils/locale/formats';

import { DEFAULT_LOCALE } from './config';

export { FORMATS };

/**
 * Reads the formatting conventions of a site locale.
 *
 * @param {string} [locale] - Site locale code.
 * @returns {import('@/utils/locale/formats').LocaleFormats} The conventions, falling
 *   back to the site's default locale for an unknown code.
 */
export const formatsFor = (locale) => formatsForWithFallback(locale, DEFAULT_LOCALE);

/**
 * Reads the full Intl tag of a site locale.
 *
 * @param {string} [locale] - Site locale code.
 * @returns {string} e.g. 'fr-FR'.
 */
export const intlLocaleFor = (locale) => formatsFor(locale).intlLocale;
