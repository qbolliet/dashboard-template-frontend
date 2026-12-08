// Importation des modules
import { formatLength, selectTokens, shortName } from '../../utils/globalTokens';
import FoundationSource from './FoundationSource';
import './Foundations.scss';

// =================================================================
// SPACING SCALE — l'échelle d'espacement
// =================================================================
// Server Component. Une ligne par token --spacing-*, dans l'ordre de typography.scss :
// palier, valeur, puis une barre de longueur `var(--token)` et l'usage. La barre a
// RÉELLEMENT la longueur du token : elle n'est pas mise à l'échelle, ce qui la rend juste
// même quand on modifie la valeur dans le SCSS.

const PREFIX = '--spacing-';

/**
 * Table of the spacing scale.
 *
 * @param {Object} props - Component props.
 * @param {Object<string, string>} [props.usage={}] - Usage text, keyed by short name (`'lg'`).
 * @param {Object} props.labels - Column headers, in the page's language.
 * @param {string} props.labels.token - Header of the step column.
 * @param {string} props.labels.value - Header of the value column.
 * @param {string} props.labels.preview - Header of the preview column.
 * @returns {JSX.Element} The rendered table.
 */
const SpacingScale = ({ usage = {}, labels }) => {
    const tokens = selectTokens(PREFIX);

    return (
        <div className="docs-foundation">
            <FoundationSource tokens={tokens} />
            <table className="docs-foundation-table docs-foundation-spacing">
                <thead>
                    <tr>
                        <th scope="col">{labels.token}</th>
                        <th scope="col">{labels.value}</th>
                        <th scope="col">{labels.preview}</th>
                    </tr>
                </thead>
                <tbody>
                    {tokens.map((token) => {
                        const key = shortName(token.name, PREFIX);

                        return (
                            <tr key={token.name}>
                                <th className="docs-foundation__mono docs-foundation__strong" scope="row" title={token.name}>{key}</th>
                                <td className="docs-foundation__mono docs-foundation__muted">{formatLength(token)}</td>
                                <td className="docs-foundation-spacing__preview">
                                    <span
                                        aria-hidden="true"
                                        className="docs-foundation-spacing__bar"
                                        style={{ width: `var(${token.name})` }} />
                                    {usage[key] && <span className="docs-foundation__usage">{usage[key]}</span>}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default SpacingScale;
