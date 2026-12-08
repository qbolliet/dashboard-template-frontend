// Importation des modules
import { bezierPoints, selectTokens, shortName, toMilliseconds } from '../../utils/globalTokens';
import FoundationSource from './FoundationSource';
import './Foundations.scss';

// =================================================================
// TRANSITION SCALE — durées et courbes d'animation
// =================================================================
// Server Component, sans JavaScript. Une carte par durée (--transition-*) et une par courbe
// (--ease-*). Chaque carte porte une piste où une pastille traverse en `var(--token)`.
//
// DÉCLENCHEMENT : une case à cocher, stylée en bouton. `:has(:checked)` sur la grille
// envoie toutes les pastilles à droite, la décocher les ramène. Les pistes partent ensemble,
// ce qui rend les écarts de durée lisibles côte à côte. La case est un vrai contrôle de
// formulaire : elle s'atteint au clavier et s'annonce, sans script ni état React.
//
// La carte d'une courbe trace aussi la courbe elle-même, depuis les quatre points de son
// `cubic-bezier()` lus dans docs/__tokens-global__.json. Sa pastille prend la durée la plus
// longue de l'échelle, pour que la forme de l'accélération se voie.

/**
 * SVG plot of a cubic Bézier easing curve, in a unit square.
 *
 * @param {Object} props - Component props.
 * @param {number[]} props.points - `[x1, y1, x2, y2]`.
 * @returns {JSX.Element} The rendered curve.
 */
const EasingCurve = ({ points }) => {
    const [x1, y1, x2, y2] = points.map((value) => value * 100);

    return (
        // Repère SVG : y croît vers le bas, d'où le `100 -` sur les ordonnées.
        <svg aria-hidden="true" className="docs-foundation-transition__curve" viewBox="-4 -4 108 108">
            <path className="docs-foundation-transition__axis" d="M0 0 V100 H100" />
            <path className="docs-foundation-transition__handle" d={`M0 100 L${x1} ${100 - y1} M100 0 L${x2} ${100 - y2}`} />
            <path className="docs-foundation-transition__path" d={`M0 100 C${x1} ${100 - y1} ${x2} ${100 - y2} 100 0`} />
        </svg>
    );
};

/**
 * Cards presenting the duration and easing tokens, with a CSS-only demo.
 *
 * @param {Object} props - Component props.
 * @param {Object<string, string>} [props.usage={}] - Usage text, keyed by short name
 *   (`'fast'`, `'collapse'`).
 * @param {Object} props.labels - Fixed words, in the page's language.
 * @param {string} props.labels.play - Text of the toggle that runs the demo.
 * @returns {JSX.Element} The rendered cards.
 */
const TransitionScale = ({ usage = {}, labels }) => {
    const durations = selectTokens('--transition-', { kind: 'duration' });
    const easings = selectTokens('--ease-', { kind: 'easing' });
    const slowest = durations.reduce(
        (longest, token) => (toMilliseconds(token.light) > toMilliseconds(longest?.light ?? '0ms') ? token : longest),
        null,
    );

    return (
        <div className="docs-foundation docs-foundation-transitions">
            <div className="docs-foundation-transitions__bar">
                <label className="docs-foundation-transitions__play">
                    <input type="checkbox" />
                    {labels.play}
                </label>
                <FoundationSource tokens={[...durations, ...easings]} />
            </div>
            <ul className="docs-foundation-grid docs-foundation-transitions__grid" role="list">
                {durations.map((token) => {
                    const key = shortName(token.name, '--transition-');

                    return (
                        <li className="docs-foundation-card docs-foundation-transition" key={token.name}>
                            <p className="docs-foundation__meta">
                                <span className="docs-foundation__mono docs-foundation__strong">{key}</span>
                                <span className="docs-foundation__mono docs-foundation__muted">
                                    {token.light} · {toMilliseconds(token.light)} ms
                                </span>
                            </p>
                            <span aria-hidden="true" className="docs-foundation-transition__track">
                                <span
                                    className="docs-foundation-transition__dot"
                                    style={{ transitionDuration: `var(${token.name})` }} />
                            </span>
                            {usage[key] && <p className="docs-foundation__usage">{usage[key]}</p>}
                        </li>
                    );
                })}
                {easings.map((token) => {
                    const key = shortName(token.name, '--ease-');
                    const points = bezierPoints(token.light);

                    return (
                        <li className="docs-foundation-card docs-foundation-transition" key={token.name}>
                            <p className="docs-foundation__meta">
                                <span className="docs-foundation__mono docs-foundation__strong">{token.name}</span>
                            </p>
                            {points && <EasingCurve points={points} />}
                            <p className="docs-foundation__mono docs-foundation__muted docs-foundation__fine">{token.light}</p>
                            <span aria-hidden="true" className="docs-foundation-transition__track">
                                <span
                                    className="docs-foundation-transition__dot"
                                    style={{
                                        transitionDuration: slowest ? `var(${slowest.name})` : undefined,
                                        transitionTimingFunction: `var(${token.name})`,
                                    }} />
                            </span>
                            {usage[key] && <p className="docs-foundation__usage">{usage[key]}</p>}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default TransitionScale;
