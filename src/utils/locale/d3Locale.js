// =================================================================
// D3 LOCALE — formateurs d3 accordés à une langue
// =================================================================
// d3-format et d3-time-format ont leur PROPRE notion de locale, indépendante d'Intl. Par
// défaut, elle vaut en-US : `format(',')` produit `1,234.5` et `utcFormat('%b')` produit
// `Jan`. Sans correction, les axes de graphique seraient en anglais sous une
// interface française, à côté d'un tableau formaté en `fr-FR` par Intl.
//
// DEUX MANIÈRES d'y remédier, et le choix ici n'est pas indifférent :
//
//   • `formatDefaultLocale(def)` / `timeFormatDefaultLocale(def)` — mutent un état
//     GLOBAL de module. Simple, mais faux dès qu'un même processus rend deux langues :
//     c'est exactement le cas au build, où `generateStaticParams` produit /fr et /en
//     dans le même processus Node. La dernière langue installée gagnerait pour
//     tout le monde, de façon non déterministe.
//   • `formatLocale(def)` / `timeFormatLocale(def)` — RENVOIENT un objet de formateurs,
//     sans toucher à l'état global.
//
// C'est la seconde qui est retenue. Aucun `*DefaultLocale` ne doit apparaître dans le
// dépôt : c'est la règle à ne pas contourner le jour où un composant paraîtra plus
// simple à écrire avec le global.
//
// Les définitions de locale sont livrées PAR d3 lui-même (`d3-format/locale/fr-FR`,
// `d3-time-format/locale/fr-FR`) et exposées par le champ `exports` des deux paquets —
// aucune dépendance supplémentaire, aucune table à maintenir à la main. Noter l'absence
// d'extension dans le spécificateur : la carte d'export est `"./locale/*": "./locale/*.json"`,
// écrire `.json` produirait `fr-FR.json.json` et un échec de résolution.
//
// Comme ./formats.js, ce module ne lit aucune configuration : l'application passe par
// src/i18n/d3Locale.js, qui fixe le repli à la langue par défaut du manifeste.

import { formatLocale } from 'd3-format';
import { timeFormatLocale } from 'd3-time-format';

import frFormat from 'd3-format/locale/fr-FR';
import enFormat from 'd3-format/locale/en-US';
import frTime from 'd3-time-format/locale/fr-FR';
import enTime from 'd3-time-format/locale/en-US';

import { formatsFor } from './formats';

// Table à imports littéraux : un `import()` construit dynamiquement depuis
// `formats.d3Locale` ne serait pas analysable par Turbopack, qui embarquerait alors les
// ~200 fichiers de locale des deux paquets.
// AJOUTER UNE LANGUE : deux lignes d'import et deux entrées ici.
const DEFINITIONS = {
    'fr-FR': { format: frFormat, time: frTime },
    'en-US': { format: enFormat, time: enTime },
};

// Les objets de locale d3 sont coûteux à construire et ne dépendent que de la langue :
// on les mémorise par code. Ce cache est un cache de VALEURS IMMUABLES, pas un état
// mutable partagé — il n'a pas le défaut des `*DefaultLocale`.
const cache = new Map();

/**
 * Builds the d3 formatters bound to a locale.
 *
 * Use these instead of importing `format` / `utcFormat` from d3 directly: the bare
 * imports carry d3's en-US default and would silently disagree with everything `Intl`
 * renders on the same screen.
 *
 * The `$` of a d3-format specifier prints nothing: the locales are built with an empty
 * currency, so the symbol never changes with the language. A measure's symbol comes from
 * its `unit`.
 *
 * @param {string} [locale] - Site locale code, e.g. 'fr'.
 * @param {string} [fallbackLocale] - Locale used when `locale` is missing or unknown;
 *   defaults to `FALLBACK_LOCALE` (see ./formats.js).
 * @returns {{format: Function, formatPrefix: Function, timeFormat: Function,
 *   utcFormat: Function, siPrefixBillion: string}} Formatter factories for that locale.
 *   `format` and `formatPrefix` take a d3-format specifier; `timeFormat` and `utcFormat`
 *   take a d3-time-format specifier.
 */
export const d3LocaleFor = (locale, fallbackLocale) => {
    const { d3Locale, siPrefixBillion } = formatsFor(locale, fallbackLocale);

    if (cache.has(d3Locale)) return cache.get(d3Locale);

    // Repli sur en-US, la locale d3 de FALLBACK_LOCALE : une langue déclarée dans FORMATS
    // mais sans définition d3 dégrade vers la même langue que les composants sans
    // `locale`. Écrit explicitement plutôt que laissé au défaut global de d3, que ce
    // module ne touche jamais.
    const definition = DEFINITIONS[d3Locale] ?? DEFINITIONS['en-US'];

    // Devise NEUTRE : les définitions de d3 portent `['€', '']` en fr-FR et `['$', '']` en
    // en-US, si bien qu'un spécificateur avec `$` (un `displayFormat` d'API tel que `$,.0f`)
    // afficherait « 1 000 € » sous /fr et « $1,000 » sous /en — la valeur changerait avec la
    // langue. La devise appartient à la donnée : on la vide pour que `$` n'invente aucun
    // symbole. Celui d'une mesure vient de son `unit`, ajouté en suffixe par les formateurs.
    const numberLocale = formatLocale({ ...definition.format, currency: ['', ''] });
    const timeLocale = timeFormatLocale(definition.time);

    const bound = {
        format: numberLocale.format,
        formatPrefix: numberLocale.formatPrefix,
        timeFormat: timeLocale.format,
        utcFormat: timeLocale.utcFormat,
        siPrefixBillion,
    };

    cache.set(d3Locale, bound);

    return bound;
};
