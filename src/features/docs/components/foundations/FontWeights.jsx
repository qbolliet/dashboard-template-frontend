// Importation des modules
import './Foundations.scss';

// =================================================================
// FONT WEIGHTS — les graisses en usage
// =================================================================
// Server Component. Les graisses ne sont pas des tokens : les composants écrivent
// `font-weight: 600` directement. La liste et les usages arrivent donc en props depuis la
// page MDX. Chaque carte rend « Aa » dans la police héritée, à la graisse annoncée.

/**
 * Cards presenting the font weights.
 *
 * @param {Object} props - Component props.
 * @param {Array<{value: number, name: string, usage?: string}>} props.weights - Weights,
 *   lightest first.
 * @returns {JSX.Element} The rendered cards.
 */
const FontWeights = ({ weights }) => (
    <ul className="docs-foundation-grid docs-foundation-weights" role="list">
        {weights.map((weight) => (
            <li className="docs-foundation-card docs-foundation-weight" key={weight.value}>
                <p
                    aria-hidden="true"
                    className="docs-foundation-weight__glyph"
                    style={{ fontWeight: weight.value }}
                >
                    Aa
                </p>
                <p className="docs-foundation__meta">
                    <span className="docs-foundation__strong">{weight.name}</span>
                    <span className="docs-foundation__mono docs-foundation__muted">{weight.value}</span>
                </p>
                {weight.usage && <p className="docs-foundation__usage">{weight.usage}</p>}
            </li>
        ))}
    </ul>
);

export default FontWeights;
