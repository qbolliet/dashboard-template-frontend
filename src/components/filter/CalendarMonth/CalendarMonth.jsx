'use client';

import { useEffect, useRef, useState } from 'react';
import VisuallyHidden from '@/components/common/VisuallyHidden';
import { ChevronIcon } from '@/components/icons';
import { DEFAULT_INTL_LOCALE } from '@/utils/format/constants';
import { mergeLabels } from '@/utils/i18n/mergeLabels';
import './CalendarMonth.scss';

// Défauts français, surchargeables par la prop `labels` (cf. mergeLabels).
const DEFAULT_LABELS = {
  previousMonth: 'Mois précédent',
  nextMonth: 'Mois suivant',
  month: 'Mois',
  year: 'Année',
};

/**
 * Month and weekday names of a locale, read from Intl rather than translated.
 *
 * @param {string} intlLocale - Full Intl tag, e.g. 'fr-FR'.
 * @returns {{months: string[], weekdays: string[]}} Months (0 = January) and short
 *   weekdays (0 = Sunday, aligned on Date.getDay()).
 */
const namesFor = (intlLocale) => {
  // UTC partout : un fuseau négatif décalerait la date d'un jour et donc le nom obtenu.
  const month = new Intl.DateTimeFormat(intlLocale, { month: 'long', timeZone: 'UTC' });
  const weekday = new Intl.DateTimeFormat(intlLocale, { weekday: 'short', timeZone: 'UTC' });
  return {
    months: Array.from({ length: 12 }, (_, i) => month.format(Date.UTC(2023, i, 1))),
    // Le 1er janvier 2023 est un dimanche : l'index 0 correspond donc à getDay() = 0.
    weekdays: Array.from({ length: 7 }, (_, i) => weekday.format(Date.UTC(2023, 0, 1 + i))),
  };
};

/**
 * Builds the visible weeks of a month (Sunday in column 0).
 *
 * Each cell carries its day number and a flag indicating whether it belongs to
 * the previous/next month (rendered greyed out and non-selectable). The grid is
 * trimmed to 5 weeks when 5 suffice to cover the month, otherwise 6.
 *
 * @param {number} year
 * @param {number} month - 0-indexed (January = 0).
 * @param {number} [firstDayOfWeek=0] - 0 for Sunday, 1 for Monday. Drives which column
 *   the week starts in, following the locale's convention.
 * @returns {Array<Array<{d: number, other: boolean, prev?: boolean, next?: boolean}>>}
 */
function buildWeeks(year, month, firstDayOfWeek = 0) {
  // Nombre de colonnes vides avant le 1er, compté depuis le premier jour de la semaine
  // de la locale (et non depuis dimanche).
  const firstWeekday = (new Date(year, month, 1).getDay() - firstDayOfWeek + 7) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev = new Date(year, month, 0).getDate();

  // Initialisation de al liste des semaines
  const weeks = [];
  let day = 1;
  let nextDay = 1;

  // Parcours des jours
  for (let row = 0; row < 6; row += 1) {
    const week = [];
    for (let col = 0; col < 7; col += 1) {
      if (row === 0 && col < firstWeekday) {
        // Remplissage avant le 1er : derniers jours du mois précédent
        week.push({ d: daysInPrev - (firstWeekday - col - 1), other: true, prev: true });
      } else if (day > daysInMonth) {
        // Débordement après le dernier jour : premiers jours du mois suivant
        week.push({ d: nextDay, other: true, next: true });
        nextDay += 1;
      } else {
        week.push({ d: day, other: false });
        day += 1;
      }
    }
    weeks.push(week);
    // 5 semaines suffisent si tous les jours sont placés ; sinon on garde la 6e
    if (day > daysInMonth && weeks.length >= 5) break;
  }
  return weeks;
}

// Compare deux dates au jour près (ignore l'heure)
const sameDay = (a, b) => a && b && a.toDateString() === b.toDateString();

/**
 * Monthly calendar grid used for single-date and range selection.
 *
 * Stateless: the selection/hover model is owned by the parent (TypeAwareInput),
 * which feeds `selected`, `rangeStart`, `rangeEnd` and `hoverDate` and reacts to
 * `onSelect`/`onHover`. Day cells from adjacent months are shown but inert.
 *
 * Bounds: a day outside [`minDate`, `maxDate`] is inert (no button), and the month
 * view never leads to a month with no selectable day. The previous/next buttons are
 * `disabled` when their target month is entirely out of bounds, PageUp/PageDown do
 * nothing in that case, an arrow key that reaches an out-of-bounds day leaves the focus
 * where it is, and the out-of-bounds months of the month selector are `disabled`.
 * The single tab stop of the grid (roving tabindex) is always a selectable day: it is
 * brought back to the first or last selectable day of the displayed month when needed.
 * A parent that displays a month with no selectable day anyway gets a grid with no day
 * button: the grid itself then takes the tab stop, so PageUp/PageDown can still lead
 * out of it, and the header controls stay reachable.
 *
 * @param {number}        year          - Displayed year.
 * @param {number}        month         - 0-indexed (January = 0).
 * @param {Function}      onMonthChange - (newMonth: number) => void.
 * @param {Function}      onYearChange  - (newYear: number) => void.
 * @param {Date|null}     [selected]    - Selected date (single mode).
 * @param {Date|null}     [rangeStart]  - Range start (range mode).
 * @param {Date|null}     [rangeEnd]    - Range end (range mode).
 * @param {Date|null}     [hoverDate]   - Hovered date (range preview).
 * @param {Function}      [onHover]     - (date: Date) => void.
 * @param {Function}      onSelect      - (date: Date) => void.
 * @param {boolean}       [navLeft]     - Show the previous-month chevron.
 * @param {boolean}       [navRight]    - Show the next-month chevron.
 * @param {Date}          [minDate]     - Earliest selectable date; earlier days render inert.
 *   Also bounds the earliest year of the year selector.
 * @param {Date}          [maxDate]     - Latest selectable date; later days render inert.
 *   Also bounds the latest year of the year selector.
 * @param {string}        [intlLocale]  - Full Intl tag driving month and weekday names
 *   and the spoken date of each cell. Month and weekday names are READ FROM Intl, not
 *   translated: they are locale data, not wording.
 * @param {number}        [firstDayOfWeek] - 0 for Sunday, 1 for Monday.
 * @param {Object}        [labels]      - Wording overrides, merged over the French
 *   defaults. Keys: `previousMonth`, `nextMonth`, `month`, `year`.
 * @returns {JSX.Element}
 */
const CalendarMonth = ({
  year,
  month,
  onMonthChange,
  onYearChange,
  selected = null,
  rangeStart = null,
  rangeEnd = null,
  hoverDate = null,
  onHover,
  onSelect,
  navLeft = true,
  navRight = true,
  minDate = null,
  maxDate = null,
  intlLocale = DEFAULT_INTL_LOCALE,
  firstDayOfWeek = 1,
  labels: labelOverrides,
}) => {
  const labels = mergeLabels(DEFAULT_LABELS, labelOverrides);
  const { months: monthNames, weekdays } = namesFor(intlLocale);

  // En-têtes de colonnes, tournés pour commencer au premier jour de la semaine de la
  // locale tout en gardant `weekdays` indexé comme getDay().
  const weekdayNames = Array.from(
    { length: 7 },
    (_, i) => weekdays[(i + firstDayOfWeek) % 7],
  );

  // Date complète lisible à haute voix, dans les conventions de la locale : l'ordre
  // jour-mois-année s'inverse en anglais.
  const cellDateFormat = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'long' });
  // Initialisation de la date du jour
  const today = new Date();
  // Initialisation des semaines d'intérêt
  const weeks = buildWeeks(year, month, firstDayOfWeek);

  // ── Bornes de sélection ────────────────────────────────────────────
  // Normalisées au jour près (l'heure des Date fournies est ignorée)
  const boundMin = minDate ? new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()) : null;
  const boundMax = maxDate ? new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate()) : null;
  // Jour hors de [minDate, maxDate] → rendu inerte (non sélectionnable)
  const isOutOfBounds = (date) => (boundMin && date < boundMin) || (boundMax && date > boundMax);
  // Un mois contient au moins un jour sélectionnable s'il n'est ni entièrement avant
  // minDate (son dernier jour précède la borne) ni entièrement après maxDate (son
  // premier jour la suit). Le mois est repéré par (y, m), m pouvant déborder de 0-11.
  const monthHasSelectable = (y, m) => !(
    (boundMin && new Date(y, m + 1, 0) < boundMin) || (boundMax && new Date(y, m, 1) > boundMax)
  );

  // ── Roving tabindex : un seul jour focusable à la fois ─────────────
  // Nombre de jours du mois affiché (borne le jour focalisable).
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Jour portant tabIndex=0. Init : sélection / borne de plage / aujourd'hui si
  // présents dans le mois affiché, sinon le 1er.
  const initialFocusDay = () => {
    const inMonth = (d) => d && d.getFullYear() === year && d.getMonth() === month;
    if (inMonth(selected)) return selected.getDate();
    if (inMonth(rangeStart)) return rangeStart.getDate();
    if (inMonth(today)) return today.getDate();
    return 1;
  };
  const [focusedDay, setFocusedDay] = useState(initialFocusDay);
  // Premier et dernier jours sélectionnables du mois affiché. Si une borne tombe dans
  // un autre mois, elle ne restreint pas celui-ci.
  const hasSelectable = monthHasSelectable(year, month);
  const firstSelectable = boundMin && boundMin > new Date(year, month, 1) ? boundMin.getDate() : 1;
  const lastSelectable = boundMax && boundMax < new Date(year, month, daysInMonth) ? boundMax.getDate() : daysInMonth;
  // Le jour focusable est toujours un jour sélectionnable du mois affiché (le parent peut
  // changer de mois, et le jour mémorisé peut tomber hors bornes). Un mois sans aucun jour
  // sélectionnable n'en a pas : la grille elle-même porte alors le tabIndex (cf. rendu).
  const tabbableDay = hasSelectable
    ? Math.min(Math.max(focusedDay, firstSelectable), lastSelectable)
    : null;

  // Réf de la grille + drapeau « déplacer réellement le focus » : posé par la
  // navigation clavier uniquement, pour ne pas voler le focus aux rendus normaux.
  const gridRef = useRef(null);
  const shouldFocusRef = useRef(false);
  useEffect(() => {
    // Focus impératif du jour focusable seulement après une action clavier.
    if (!shouldFocusRef.current) return;
    shouldFocusRef.current = false;
    gridRef.current?.querySelector('button.calendar__day[tabindex="0"]')?.focus();
  });

  // Plage d'années du sélecteur : dérivée des bornes de sélection minDate/maxDate ;
  // repli année courante −30 à +5 lorsqu'une borne est absente.
  const minY = boundMin?.getFullYear() ?? today.getFullYear() - 30;
  const maxY = boundMax?.getFullYear() ?? today.getFullYear() + 5;
  const years = Array.from({ length: maxY - minY + 1 }, (_, i) => minY + i);

  // Date réelle d'une cellule (résout le report d'année/mois pour les cellules « autres »)
  const cellDate = (cell) => {
    if (cell.other && cell.prev) {
      const m = month === 0 ? 11 : month - 1;
      const y = month === 0 ? year - 1 : year;
      return new Date(y, m, cell.d);
    }
    if (cell.other && cell.next) {
      const m = month === 11 ? 0 : month + 1;
      const y = month === 11 ? year + 1 : year;
      return new Date(y, m, cell.d);
    }
    return new Date(year, month, cell.d);
  };

  // Classe d'un jour selon son état (sélection, plage, aujourd'hui, hors-mois)
  const dayClass = (cell) => {
    const classes = ['calendar__day'];
    if (cell.other) {
      classes.push('calendar__day--other');
      return classes.join(' ');
    }

    const date = new Date(year, month, cell.d);
    // Jour hors des bornes de sélection : atténué et inerte (comme un jour hors-mois)
    if (isOutOfBounds(date)) {
      classes.push('calendar__day--disabled');
      return classes.join(' ');
    }
    if (sameDay(date, today)) classes.push('calendar__day--today');

    // Sélection unique
    if (sameDay(date, selected)) {
      classes.push('calendar__day--selected');
      return classes.join(' ');
    }

    // Plage confirmée (rangeStart + rangeEnd) ou prévisualisée (rangeStart + hoverDate).
    // On normalise les bornes pour gérer une sélection « à rebours ».
    const previewEnd = rangeEnd || (rangeStart ? hoverDate : null);
    if (rangeStart && previewEnd) {
      const lo = rangeStart < previewEnd ? rangeStart : previewEnd;
      const hi = rangeStart < previewEnd ? previewEnd : rangeStart;
      if (sameDay(date, lo)) classes.push('calendar__day--range-start');
      if (sameDay(date, hi)) classes.push('calendar__day--range-end');
      if (date > lo && date < hi) classes.push('calendar__day--in-range');
    } else if (sameDay(date, rangeStart)) {
      // Première borne posée, en attente de la seconde
      classes.push('calendar__day--range-start');
    }

    return classes.join(' ');
  };

  // Mois voisins (report d'année aux bornes de janvier/décembre)
  const prevYear = month === 0 ? year - 1 : year;
  const prevMonth = month === 0 ? 11 : month - 1;
  const nextYear = month === 11 ? year + 1 : year;
  const nextMonth = month === 11 ? 0 : month + 1;
  // Un mois entièrement hors bornes n'est jamais atteint : ni par les boutons, ni au clavier
  const canGoPrev = monthHasSelectable(prevYear, prevMonth);
  const canGoNext = monthHasSelectable(nextYear, nextMonth);

  // Navigation mois précédent / suivant (avec report d'année aux bornes)
  const goPrev = () => {
    if (!canGoPrev) return;
    if (month === 0) { onMonthChange(11); onYearChange(year - 1); }
    else onMonthChange(month - 1);
  };
  const goNext = () => {
    if (!canGoNext) return;
    if (month === 11) { onMonthChange(0); onYearChange(year + 1); }
    else onMonthChange(month + 1);
  };

  // Changement d'année depuis le sélecteur : si le mois affiché n'existe pas dans
  // l'année choisie (hors bornes), on le ramène au mois de la borne la plus proche.
  const handleYearSelect = (e) => {
    const y = Number(e.target.value);
    onYearChange(y);
    if (monthHasSelectable(y, month)) return;
    onMonthChange(boundMin && new Date(y, month + 1, 0) < boundMin ? boundMin.getMonth() : boundMax.getMonth());
  };

  // Bascule vers le jour `day` du mois courant et demande le focus impératif.
  const focusDay = (day) => { setFocusedDay(day); shouldFocusRef.current = true; };

  // Déplace le focus de `delta` jours depuis le jour focusable. La date visée est
  // calculée par Date (qui reporte le débordement sur le mois voisin) : si elle est hors
  // bornes, rien ne bouge ; si elle déborde du mois, on bascule de mois et on recale le
  // jour relatif.
  const moveBy = (delta) => {
    const target = new Date(year, month, tabbableDay + delta);
    if (isOutOfBounds(target)) return;
    if (target.getMonth() === month) focusDay(target.getDate());
    else if (target < new Date(year, month, 1)) { goPrev(); focusDay(target.getDate()); }
    else { goNext(); focusDay(target.getDate()); }
  };

  // ── Navigation clavier dans la grille (pattern grille WAI-ARIA) ─────
  // Flèches = ±1 jour / ±1 semaine ; Home/End = début/fin de semaine ;
  // PageUp/PageDown = mois précédent/suivant ; Enter/Espace = sélection.
  // Le franchissement d'une borne de mois recale le mois via onMonthChange.
  const handleGridKeyDown = (e) => {
    const daysInPrev = new Date(prevYear, prevMonth + 1, 0).getDate();
    const daysInNext = new Date(nextYear, nextMonth + 1, 0).getDate();

    // Mois sans jour sélectionnable (imposé par le parent) : seules les touches de page
    // restent actives, pour permettre de quitter ce mois.
    if (tabbableDay === null) {
      if (e.key === 'PageUp') { e.preventDefault(); if (canGoPrev) { goPrev(); focusDay(daysInPrev); } }
      if (e.key === 'PageDown') { e.preventDefault(); if (canGoNext) { goNext(); focusDay(1); } }
      return;
    }

    // Colonne du jour focusable dans la semaine de la locale (0 = premier jour de la semaine)
    const column = (new Date(year, month, tabbableDay).getDay() - firstDayOfWeek + 7) % 7;

    switch (e.key) {
      case 'ArrowLeft': e.preventDefault(); moveBy(-1); break;
      case 'ArrowRight': e.preventDefault(); moveBy(1); break;
      case 'ArrowUp': e.preventDefault(); moveBy(-7); break;
      case 'ArrowDown': e.preventDefault(); moveBy(7); break;
      // Début/fin de semaine, bornés aux jours sélectionnables du mois affiché
      case 'Home': e.preventDefault(); focusDay(Math.max(firstSelectable, tabbableDay - column)); break;
      case 'End': e.preventDefault(); focusDay(Math.min(lastSelectable, tabbableDay + (6 - column))); break;
      // Mois précédent/suivant en conservant le jour (clampé sur la longueur du mois, puis
      // sur les jours sélectionnables au rendu). Sans effet si le mois cible est hors bornes.
      case 'PageUp':
        e.preventDefault();
        if (canGoPrev) { goPrev(); focusDay(Math.min(tabbableDay, daysInPrev)); }
        break;
      case 'PageDown':
        e.preventDefault();
        if (canGoNext) { goNext(); focusDay(Math.min(tabbableDay, daysInNext)); }
        break;
      case 'Enter':
      case ' ': {
        e.preventDefault();
        // tabbableDay est sélectionnable par construction
        onSelect(new Date(year, month, tabbableDay));
        break;
      }
      default:
    }
  };

  return (
    <div className="calendar">
      <header className="calendar__header">
        {navLeft ? (
          <button type="button" className="calendar__nav" onClick={goPrev} disabled={!canGoPrev}>
            <ChevronIcon direction="left" />
            <VisuallyHidden>{labels.previousMonth}</VisuallyHidden>
          </button>
        ) : (
          <span className="calendar__nav-spacer" aria-hidden="true" />
        )}

        <span className="calendar__title">
          <select
            className="calendar__select"
            value={month}
            onChange={(e) => onMonthChange(Number(e.target.value))}
            aria-label={labels.month}>
            {monthNames.map((label, i) => (
              <option key={label} value={i} disabled={!monthHasSelectable(year, i)}>{label}</option>
            ))}
          </select>
          <select
            className="calendar__select"
            value={year}
            onChange={handleYearSelect}
            disabled={minY === maxY}
            aria-label={labels.year}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </span>

        {navRight ? (
          <button type="button" className="calendar__nav" onClick={goNext} disabled={!canGoNext}>
            <ChevronIcon direction="right" />
            <VisuallyHidden>{labels.nextMonth}</VisuallyHidden>
          </button>
        ) : (
          <span className="calendar__nav-spacer" aria-hidden="true" />
        )}
      </header>

      <table
        className="calendar__grid"
        role="grid"
        // Sans jour sélectionnable, la grille prend elle-même le point d'arrêt du Tab
        tabIndex={hasSelectable ? undefined : 0}
        onKeyDown={handleGridKeyDown}
        ref={gridRef}>
        <thead>
          <tr>
            {weekdayNames.map((label) => <th key={label} scope="col" className="calendar__weekday">{label}</th>)}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, ri) => (
            <tr key={ri}>
              {week.map((cell, ci) => {
                const date = cellDate(cell);
                // Jours « autres mois » ou hors bornes : visuels mais inertes (hors arbre a11y)
                if (cell.other || isOutOfBounds(date)) {
                  return (
                    <td key={ci} className="calendar__cell">
                      <span className={dayClass(cell)} aria-hidden="true">{cell.d}</span>
                    </td>
                  );
                }
                const cls = dayClass(cell);
                // État ARIA dérivé des classes (évite de recalculer la logique de plage)
                const isSelected = /--selected|--range-start|--range-end/.test(cls);
                const isToday = /--today/.test(cls);
                return (
                  <td key={ci} className="calendar__cell">
                    <button
                      type="button"
                      className={cls}
                      // Date complète lisible pour les lecteurs d'écran
                      aria-label={cellDateFormat.format(date)}
                      // Bouton bascule : « pressé » = jour sélectionné / borne de plage
                      // (aria-pressed est valable sur un button, contrairement à aria-selected)
                      aria-pressed={isSelected}
                      aria-current={isToday ? 'date' : undefined}
                      // Roving tabindex : un seul jour atteignable au Tab
                      tabIndex={cell.d === tabbableDay ? 0 : -1}
                      onClick={() => { setFocusedDay(cell.d); onSelect(date); }}
                      onMouseEnter={() => onHover?.(date)}>
                      {cell.d}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default CalendarMonth;
