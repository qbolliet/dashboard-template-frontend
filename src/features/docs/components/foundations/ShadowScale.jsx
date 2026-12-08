// Importation des modules
import { selectTokens, shortName } from '../../utils/globalTokens';
import FoundationSource from './FoundationSource';
import './Foundations.scss';

// =================================================================
// SHADOW SCALE — les niveaux d'élévation
// =================================================================
// Server Component. Une tuile par token --shadow-* : une carte en surface posée sur le fond
// ambiant, portant `box-shadow: var(--token)`, puis le nom, l'usage et la valeur déclarée.

const PREFIX = '--shadow-';

/**
 * Tiles presenting the shadow tokens.
 *
 * @param {Object} props - Component props.
 * @param {Object<string, string>} [props.usage={}] - Usage text, keyed by short name (`'md'`).
 * @returns {JSX.Element} The rendered tiles.
 */
const ShadowScale = ({ usage = {} }) => {
    const tokens = selectTokens(PREFIX);

    return (
        <div className="docs-foundation">
            <FoundationSource tokens={tokens} />
            <ul className="docs-foundation-grid docs-foundation-shadows" role="list">
                {tokens.map((token) => {
                    const key = shortName(token.name, PREFIX);

                    return (
                        <li className="docs-foundation-card docs-foundation-shadow" key={token.name}>
                            <span className="docs-foundation-shadow__stage" aria-hidden="true">
                                <span
                                    className="docs-foundation-shadow__chip"
                                    style={{ boxShadow: `var(${token.name})` }} />
                            </span>
                            <p className="docs-foundation__meta">
                                <span className="docs-foundation__mono docs-foundation__strong">{key}</span>
                                <span className="docs-foundation__mono docs-foundation__muted">{token.name}</span>
                            </p>
                            {usage[key] && <p className="docs-foundation__usage">{usage[key]}</p>}
                            <p className="docs-foundation__mono docs-foundation__muted docs-foundation__fine">{token.light}</p>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default ShadowScale;
