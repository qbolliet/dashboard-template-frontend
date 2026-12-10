// Importation des modules
import LegendGlyph from '../LegendGlyph/LegendGlyph';
import './ChannelLegend.scss';

/**
 * Legend grouped by encoding channel (color / style / marker / confidence band),
 * one titled group per active channel. Hovering an item fades the other items of
 * its own channel — `hovered` drives the color/style/marker groups, `hoveredCI`
 * drives the confidence-band group separately, so hovering a CI level never fades
 * the series legend and vice versa. Shared by `<Chart>` and the point and flow
 * legends of `<Globe>`.
 *
 * Rendered as a nested list (group list → item list) rather than `<div>`s: each
 * group's item list is a real `<ul>`, its `<li>` wrappers laid out with
 * `display: contents` so they carry no visual footprint of their own (see
 * ChannelLegend.scss) — the interactive `<button>` inside keeps the exact flex/gap
 * layout of plain `<div>`s.
 *
 * @param {Array<Object>} groups - Legend groups, one per active channel:
 *   `{channel, label, items}`, `channel` being 'color', 'style', 'marker' or 'ciband',
 *   and each item `{key, color, dash, hatch, marker, opacity, ciMode}`.
 * @param {*} [hovered] - Hovered series key (color/style/marker groups).
 * @param {*} [hoveredCI] - Hovered confidence-band key.
 * @param {function(*, object): void} [onHover] - Called with (key, group) on
 *   pointer enter or keyboard focus, (null, group) on pointer leave or blur.
 * @param {'vertical'|'horizontal'} [layout='vertical'] - Group layout direction.
 * @param {'dash'|'hatch'} [styleGlyph='dash'] - Glyph variant for the 'style' channel
 *   (dashed line for line charts, hachure swatch for bar charts).
 * @param {string} [className] - Additional class(es) on the root list (e.g. to set the
 *   `currentColor` of glyphs drawn without a color channel).
 * @returns {JSX.Element}
 */
const ChannelLegend = ({ groups, hovered, hoveredCI, onHover, layout = 'vertical', styleGlyph = 'dash', className }) => {
  return (
    <ul className={`legend legend--channels${layout === 'horizontal' ? ' legend--h' : ''}${className ? ` ${className}` : ''}`}>
      {groups.map((group) => {
        // L'intervalle de confiance s'isole de la légende de série : il a son propre survol.
        const groupHover = group.channel === 'ciband' ? hoveredCI : hovered;
        return (
          <li className="legend-group" key={`${group.channel}·${group.label}`}>
            <span className="legend-label">{group.label}</span>
            <ul className={`legend-group-items${group.channel === 'ciband' ? ' legend-group-items--ci' : ''}`}>
              {group.items.map((it) => (
                <li key={String(it.key)}>
                  <button
                    type="button"
                    className={`legend-item${groupHover != null && groupHover !== it.key ? ' legend--faded' : ''}`}
                    onMouseEnter={() => onHover?.(it.key, group)}
                    onMouseLeave={() => onHover?.(null, group)}
                    onFocus={() => onHover?.(it.key, group)}
                    onBlur={() => onHover?.(null, group)}>
                    <span className="legend-glyph">
                      <LegendGlyph
                        type={group.channel}
                        color={it.color}
                        dash={it.dash}
                        marker={it.marker}
                        hatch={it.hatch}
                        opacity={it.opacity}
                        ciMode={it.ciMode}
                        styleGlyph={styleGlyph} />
                    </span>
                    <span className="legend-text">{String(it.key)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
};

export default ChannelLegend;
