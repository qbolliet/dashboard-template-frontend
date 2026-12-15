// =================================================================
// FORMAT NUMBER — formatage numérique localisé (sans dépendance React)
// =================================================================
// Formatteur canonique partagé par les consommateurs qui affichent un chiffre :
// <StatCard> (src/components/ui/) et la feature table (formatCell.js). Il vit dans
// la couche transverse src/utils/ car src/components/ ne peut pas dépendre de
// src/features/, et la table ne doit pas dépendre des internes d'un composant UI.


import { DEFAULT_INTL_LOCALE } from './constants';

// Mémoïsation par locale : construire un Intl.NumberFormat coûte, et ces valeurs ne
// dépendent que de la langue.
const percentSuffixCache = new Map();

/**
 * Derives how a locale writes the percent sign, separator included.
 *
 * French wants a narrow no-break space before the sign, English wants nothing. Rather
 * than maintaining that table by hand, the value is read out of Intl itself: format 1 as
 * a percentage and keep everything that follows the digits. This module lives in
 * `src/utils/` and must stay free of configuration imports, so asking the platform is
 * also the only way to know without coupling.
 *
 * @param {string} locale - Full Intl tag.
 * @returns {string} The suffix, e.g. ' %' in French or '%' in English.
 */
const percentSuffixFor = (locale) => {
  if (percentSuffixCache.has(locale)) return percentSuffixCache.get(locale);

  let suffix = ' %';
  try {
    const parts = new Intl.NumberFormat(locale, { style: 'percent' }).formatToParts(1);
    const signIndex = parts.findIndex((part) => part.type === 'percentSign');

    if (signIndex > -1) {
      // Le séparateur éventuel est la partie « literal » qui précède immédiatement le
      // signe ; certaines locales le placent AVANT le nombre, auquel cas il n'y a pas de
      // suffixe à déduire et le défaut fait l'affaire.
      const previous = parts[signIndex - 1];
      const separator = previous && previous.type === 'literal' ? previous.value : '';
      suffix = signIndex > 0 ? separator + parts[signIndex].value : ' %';
    }
  } catch {
    // Locale inconnue de l'environnement : on garde le défaut.
  }

  percentSuffixCache.set(locale, suffix);

  return suffix;
};

// L'avertissement n'est émis qu'une fois par chargement du module : une colonne de tableau
// mal déclarée l'afficherait sinon à chaque cellule, à chaque rendu.
let missingCurrencyWarned = false;

/**
 * Warns, once and outside production, that `style: 'currency'` came without a `currency`.
 */
const warnMissingCurrency = () => {
  if (missingCurrencyWarned || process.env.NODE_ENV === 'production') return;
  missingCurrencyWarned = true;
  console.warn(
    "formatNumber: style 'currency' needs a `currency` option (ISO 4217 code, e.g. 'EUR'). "
    + 'The currency belongs to the data, not to the language, so there is no default: '
    + 'the value is formatted as a plain number.',
  );
};

/**
 * Format specification driving {@link formatNumber}. Every field is optional.
 *
 * @typedef {Object} FormatSpec
 * @property {('number'|'currency'|'percent')} [style] - Formatting mode. 'currency' with a
 *   `currency` code delegates entirely to Intl.NumberFormat and returns early (prefix/suffix/unit
 *   are ignored on that branch); without a code it formats a plain number. 'percent' does NOT use Intl's percent style (no ×100 multiplication): it formats
 *   the raw number and appends the locale's percent suffix unless a custom `suffix` is
 *   provided.
 * @property {string} [currency] - ISO 4217 code used when style is 'currency'. Required there: the
 *   currency belongs to the data, never to the language, so there is no default. Without it, the
 *   value is formatted as a plain decimal number and a warning is logged once (outside
 *   production). Only the symbol's position and the separators follow `locale`.
 * @property {string} [locale] - Intl locale (default: DEFAULT_INTL_LOCALE, kept explicit so server and
 *   client render identically regardless of the runtime's environment locale).
 * @property {number} [decimals] - Sets both minimumFractionDigits and maximumFractionDigits.
 * @property {number} [minDecimals] - Overrides minimumFractionDigits after `decimals` is applied.
 * @property {number} [maxDecimals] - Overrides maximumFractionDigits after `decimals` is applied.
 *   When both bounds end up defined and the minimum exceeds the maximum, the explicitly
 *   provided one wins over the one merely inherited from `decimals`: with
 *   `{ decimals: 3, maxDecimals: 1 }` the minimum drops to 1, while with
 *   `{ decimals: 1, minDecimals: 3 }` the maximum rises to 3. When both bounds are explicit
 *   (`{ minDecimals: 3, maxDecimals: 1 }`), the upper bound wins and the minimum drops.
 * @property {boolean} [compact] - Uses Intl's 'compact' notation (e.g. 1.2M).
 * @property {string} [prefix] - Text prepended to the formatted number (ignored on the
 *   'currency' branch).
 * @property {string} [suffix] - Text appended to the formatted number (ignored on the
 *   'currency' branch). Takes precedence over the implicit ' %' / unit suffixes.
 * @property {string} [unit] - Appended as ' ' + unit when no suffix has already been set
 *   (i.e. no explicit `suffix` and style is not 'percent').
 * @property {string} [displayFormat] - d3-format specifier (e.g. ',.2f', '.1%') from the API
 *   metadata. Read by `formatValue`, not by this function: where a spec reaches both
 *   (StatCard), `displayFormat` wins and the Intl fields above are ignored; `unit` is then
 *   appended by `formatValue`.
 */

/**
 * Formats a numeric value via `Intl.NumberFormat`, driven by a FormatSpec.
 * Accepts tolerant textual input (e.g. "1 234,5", French thousands separator
 * + comma decimal) in addition to plain numbers.
 *
 * Empty values are not handled here: guard for null/'' upstream, where the caller
 * knows which placeholder to display.
 *
 * @param {number|string} value - Raw value to format.
 * @param {FormatSpec} f - Formatting instructions.
 * @returns {string} Localized, formatted string (or the raw value stringified
 *   when parsing fails).
 */
export function formatNumber(value, f) {
  // Parsing tolérant : espace = séparateur de milliers, virgule = décimale.
  const raw = typeof value === 'number'
    ? value
    : parseFloat(String(value).replace(/\s/g, '').replace(',', '.'));
  if (Number.isNaN(raw)) return String(value);

  const locale = f.locale || DEFAULT_INTL_LOCALE;
  const opts = {};
  if (f.decimals != null) { opts.minimumFractionDigits = f.decimals; opts.maximumFractionDigits = f.decimals; }
  if (f.minDecimals != null) opts.minimumFractionDigits = f.minDecimals;
  if (f.maxDecimals != null) opts.maximumFractionDigits = f.maxDecimals;
  if (f.compact) opts.notation = 'compact';

  // Garde-fou : Intl lève une RangeError si les DEUX bornes sont fournies et que min > max
  // (ex. { decimals: 3, maxDecimals: 1 }). Non rattrapée, elle remonterait hors du render et
  // ferait tomber la route entière. On arbitre en faveur de la borne EXPLICITE, c'est-à-dire
  // celle posée par minDecimals/maxDecimals — une borne héritée de `decimals` n'est qu'un
  // défaut et doit céder. Si les deux sont explicites, c'est la borne haute qui gagne, par
  // cohérence avec l'ordre d'application documenté.
  // Quand une seule borne est fournie, ECMA-402 rabat lui-même la borne par défaut : rien à faire.
  if (opts.minimumFractionDigits != null
    && opts.maximumFractionDigits != null
    && opts.minimumFractionDigits > opts.maximumFractionDigits) {
    if (f.maxDecimals != null) {
      opts.minimumFractionDigits = opts.maximumFractionDigits;
    } else {
      opts.maximumFractionDigits = opts.minimumFractionDigits;
    }
  }

  if (f.style === 'currency' && f.currency) {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: f.currency, ...opts }).format(raw);
  }
  // Pas de devise implicite : 1 000 € ne doit jamais devenir 1 000 $ parce que la langue change.
  // Sans code, on retombe sur la branche décimale ci-dessous (prefix / suffix / unit y restent
  // utilisables, le symbole d'une mesure pouvant venir de son `unit`) et on prévient, une fois.
  if (f.style === 'currency') warnMissingCurrency();
  const s = new Intl.NumberFormat(locale, opts).format(raw);
  const prefix = f.prefix || '';
  let suffix = f.suffix || '';
  if (f.style === 'percent' && !suffix) suffix = percentSuffixFor(locale);
  if (f.unit && !suffix) suffix = ` ${f.unit}`;
  return prefix + s + suffix;
}
