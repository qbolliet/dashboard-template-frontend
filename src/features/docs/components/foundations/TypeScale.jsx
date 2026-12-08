// Importation des modules
import { formatLength, selectTokens, shortName } from '../../utils/globalTokens';
import FoundationSource from './FoundationSource';
import './Foundations.scss';

// =================================================================
// TYPE SCALE — l'échelle des tailles de police
// =================================================================
// Server Component. Une ligne par token --font-size-*, dans l'ordre de typography.scss :
// palier, valeur (rem et px, lues dans docs/__tokens-global__.json), puis un texte d'exemple
// rendu à `var(--token)` et son usage. Le texte d'exemple et les usages viennent de la page.

const PREFIX = '--font-size-';

/**
 * Table of the font-size scale.
 *
 * @param {Object} props - Component props.
 * @param {string} props.sample - Text rendered at every size.
 * @param {Object<string, string>} [props.usage={}] - Usage text, keyed by short name (`'xs'`).
 * @param {Object} props.labels - Column headers, in the page's language.
 * @param {string} props.labels.token - Header of the step column.
 * @param {string} props.labels.value - Header of the value column.
 * @param {string} props.labels.preview - Header of the preview column.
 * @returns {JSX.Element} The rendered table.
 */
const TypeScale = ({ sample, usage = {}, labels }) => {
    const tokens = selectTokens(PREFIX);

    return (
        <div className="docs-foundation">
            <FoundationSource tokens={tokens} />
            <table className="docs-foundation-table docs-foundation-type-scale">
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
                                <td className="docs-foundation-type-scale__preview">
                                    <span
                                        className="docs-foundation-type-scale__sample"
                                        style={{ fontSize: `var(${token.name})` }}
                                    >
                                        {sample}
                                    </span>
                                    {usage[key] && <span className="docs-foundation-type-scale__usage">{usage[key]}</span>}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default TypeScale;
