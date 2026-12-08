// Importation des modules
import { selectTokens, shortName } from '../../utils/globalTokens';
import FoundationSource from './FoundationSource';
import './Foundations.scss';

// =================================================================
// LINE HEIGHTS — les interlignes
// =================================================================
// Server Component. Une carte par token --line-height-* : nom, valeur lue dans
// docs/__tokens-global__.json, puis un paragraphe composé à `var(--token)`. Le filet
// vertical à gauche du paragraphe matérialise la hauteur du bloc, donc l'interligne.

const PREFIX = '--line-height-';

/**
 * Cards presenting the line-height tokens.
 *
 * @param {Object} props - Component props.
 * @param {Object<string, string>} props.samples - Sample paragraph, keyed by short name
 *   (`'tight'`).
 * @returns {JSX.Element} The rendered cards.
 */
const LineHeights = ({ samples }) => {
    const tokens = selectTokens(PREFIX);

    return (
        <div className="docs-foundation">
            <FoundationSource tokens={tokens} />
            <ul className="docs-foundation-grid docs-foundation-line-heights" role="list">
                {tokens.map((token) => {
                    const key = shortName(token.name, PREFIX);

                    return (
                        <li className="docs-foundation-card docs-foundation-line-height" key={token.name}>
                            <p className="docs-foundation__meta">
                                <span className="docs-foundation__mono docs-foundation__strong">{key}</span>
                                <span className="docs-foundation__mono docs-foundation__muted">{token.light}</span>
                            </p>
                            <p
                                className="docs-foundation-line-height__sample"
                                style={{ lineHeight: `var(${token.name})` }}
                            >
                                {samples[key]}
                            </p>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default LineHeights;
