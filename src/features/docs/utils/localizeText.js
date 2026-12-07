// Importation des modules
import { isValidElement } from 'react';
import { resolveLocalized } from '@/utils/i18n/resolveLocalized';

// =================================================================
// LOCALIZE TEXT — libellés `{ fr, en }` des schémas de playground
// =================================================================
// Les schémas de docs/playgrounds/*.jsx déclarent leurs libellés (label des contrôles,
// libellés d'options, placeholder, hint, valeurs textuelles par défaut) soit en chaîne —
// la même dans toutes les langues —, soit en objet `{ fr: '…', en: '…' }`. Ce module
// choisit la bonne variante pour la langue de la page, avec le repli de
// `resolveLocalized` (langue demandée › langue de référence › première disponible).
//
// Le piège évité ici : un `hint` peut être un élément React (<>…</>), et un défaut de
// contrôle peut être un objet légitime. Seul un objet SIMPLE dont TOUTES les clés ont la
// forme d'un code de langue (`fr`, `en`, `pt-BR`) est traité comme une carte de
// traductions ; tout le reste traverse inchangé.

const LOCALE_KEY = /^[a-z]{2}(-[A-Z]{2})?$/;

/**
 * Tells whether a value is a `{ fr, en }` map of translations.
 *
 * @param {*} value - Any schema value.
 * @returns {boolean} True for a plain object whose keys are all locale codes.
 */
export const isLocaleMap = (value) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value) || isValidElement(value)) {
        return false;
    }
    if (Object.getPrototypeOf(value) !== Object.prototype) return false;

    const keys = Object.keys(value);
    return keys.length > 0 && keys.every((key) => LOCALE_KEY.test(key));
};

/**
 * Resolves a possibly-localized schema value for the current page language.
 *
 * @param {*} value - A string, a `{ fr, en }` map, a React node or any other value.
 * @param {string} locale - Current documentation locale.
 * @param {string} defaultLocale - Reference locale, first fallback.
 * @returns {*} The matching variant of a locale map (string or React node), the value
 *   untouched otherwise.
 */
export const localizeText = (value, locale, defaultLocale) => {
    if (!isLocaleMap(value)) return value;

    // Une carte de fragments React (`hint`) : `resolveLocalized` ne lit que des chaînes et
    // rendrait un paragraphe vide. Même ordre de repli, appliqué aux nœuds eux-mêmes.
    const variants = [value[locale], value[defaultLocale], ...Object.values(value)];
    const node = variants.find((variant) => variant != null && variant !== '');
    return typeof node === 'object'
        ? node
        : resolveLocalized(value, locale, defaultLocale);
};
