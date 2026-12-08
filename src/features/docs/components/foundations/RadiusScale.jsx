// Importation des modules
import { formatLength, selectTokens, shortName } from '../../utils/globalTokens';
import FoundationSource from './FoundationSource';
import './Foundations.scss';

// =================================================================
// RADIUS SCALE — les rayons de bordure
// =================================================================
// Server Component. Une carte par token --border-radius-*. L'aperçu est un rectangle PLUS
// LARGE QUE HAUT, avec un carré au centre, tous deux arrondis à `var(--token)`. Ce format
// montre la différence entre `full` (50 % : ellipse sur le rectangle, cercle sur le carré)
// et `pill` (rayon fixe : gélule sur le rectangle), que deux carrés cacheraient.

const PREFIX = '--border-radius-';

/**
 * Cards presenting the border-radius tokens.
 *
 * @param {Object} props - Component props.
 * @param {Object<string, string>} [props.usage={}] - Usage text, keyed by short name (`'md'`).
 * @returns {JSX.Element} The rendered cards.
 */
const RadiusScale = ({ usage = {} }) => {
    const tokens = selectTokens(PREFIX);

    return (
        <div className="docs-foundation">
            <FoundationSource tokens={tokens} />
            <ul className="docs-foundation-grid docs-foundation-radii" role="list">
                {tokens.map((token) => {
                    const key = shortName(token.name, PREFIX);
                    const radius = { borderRadius: `var(${token.name})` };

                    return (
                        <li className="docs-foundation-card docs-foundation-radius" key={token.name}>
                            <span aria-hidden="true" className="docs-foundation-radius__demo" style={radius}>
                                <span className="docs-foundation-radius__inner" style={radius} />
                            </span>
                            <p className="docs-foundation__meta">
                                <span className="docs-foundation__mono docs-foundation__strong">{key}</span>
                                <span className="docs-foundation__mono docs-foundation__muted">{formatLength(token)}</span>
                            </p>
                            {usage[key] && <p className="docs-foundation__usage">{usage[key]}</p>}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default RadiusScale;
