// Importation des modules
import { selectTokens, shortName } from '../../utils/globalTokens';
import FoundationSource from './FoundationSource';
import './Foundations.scss';

// =================================================================
// Z-INDEX SCALE — l'ordre d'empilement
// =================================================================
// Server Component. Une ligne par token --z-*, du plan le plus bas au plus haut : palier,
// valeur lue dans docs/__tokens-global__.json, usage. Aucun aperçu n'applique ces valeurs :
// un élément de la page à z-index 1080 passerait au-dessus du bandeau de la documentation.

const PREFIX = '--z-';

/**
 * Table of the z-index tokens, lowest layer first.
 *
 * @param {Object} props - Component props.
 * @param {Object<string, string>} [props.usage={}] - Usage text, keyed by short name
 *   (`'modal'`).
 * @param {Object} props.labels - Column headers, in the page's language.
 * @param {string} props.labels.token - Header of the layer column.
 * @param {string} props.labels.value - Header of the value column.
 * @param {string} props.labels.usage - Header of the usage column.
 * @returns {JSX.Element} The rendered table.
 */
const ZIndexScale = ({ usage = {}, labels }) => {
    // Tri par valeur : l'ordre d'empilement, pas l'ordre d'écriture, est ce qu'on lit ici.
    const tokens = selectTokens(PREFIX).sort((a, b) => Number(a.light) - Number(b.light));

    return (
        <div className="docs-foundation">
            <FoundationSource tokens={tokens} />
            <table className="docs-foundation-table docs-foundation-z-index">
                <thead>
                    <tr>
                        <th scope="col">{labels.token}</th>
                        <th scope="col">{labels.value}</th>
                        <th scope="col">{labels.usage}</th>
                    </tr>
                </thead>
                <tbody>
                    {tokens.map((token) => {
                        const key = shortName(token.name, PREFIX);

                        return (
                            <tr key={token.name}>
                                <th className="docs-foundation__mono docs-foundation__strong" scope="row" title={token.name}>{key}</th>
                                <td className="docs-foundation__mono docs-foundation__muted">{token.light}</td>
                                <td className="docs-foundation__usage">{usage[key]}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default ZIndexScale;
