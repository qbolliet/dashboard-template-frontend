// Importation des modules
import { referenceOf, selectTokens } from '../../utils/globalTokens';
import FoundationSource from './FoundationSource';
import './Foundations.scss';

// =================================================================
// COLOR ROLES — les tokens sémantiques de couleur, groupés par rôle
// =================================================================
// Server Component. Liste les tokens de couleur de src/styles/globals/tokens/, lus dans
// docs/__tokens-global__.json : pastille vivante, nom, usage, primitive visée.
//
// La page MDX fournit le DÉCOUPAGE (groupes et motifs de noms) et les textes d'usage. La
// liste des tokens, elle, vient du JSON : un token ajouté au fichier sémantique apparaît
// dans le groupe dont il porte le préfixe, ou à défaut dans le groupe « autres ». Aucun
// token ne disparaît donc en silence d'une page qui n'aurait pas été mise à jour.
//
// La pastille vaut `hsl(var(--token))` : elle prend la valeur du thème de son ancêtre
// `[data-theme]` le plus proche, page entière comme cadre local.

const SEMANTIC_FILES = 'src/styles/globals/tokens/';

/**
 * Table of the semantic colour tokens, one group per role.
 *
 * @param {Object} props - Component props.
 * @param {Array<{title: string, match: string[]}>} props.groups - Roles, in display order.
 *   A token joins the first group one of whose `match` prefixes starts its name.
 * @param {Object<string, string>} [props.usage={}] - Usage text, keyed by full token name.
 * @param {Object} props.labels - Column headers and fixed words, in the page's language.
 * @param {string} props.labels.token - Header of the name column.
 * @param {string} props.labels.usage - Header of the usage column.
 * @param {string} props.labels.value - Header of the value column.
 * @param {string} props.labels.dark - Tag of a value redeclared in the dark theme.
 * @param {string} props.labels.other - Title of the group of unmatched tokens.
 * @returns {JSX.Element} The rendered table.
 */
const ColorRoles = ({ groups, usage = {}, labels }) => {
    const tokens = selectTokens('--color-', { file: SEMANTIC_FILES, kind: 'color' });

    // Répartition : chaque token rejoint le PREMIER groupe qui le reconnaît.
    const claimed = new Set();
    const sections = groups.map((group) => {
        const rows = tokens.filter((token) => !claimed.has(token.name)
            && group.match.some((prefix) => token.name.startsWith(prefix)));
        rows.forEach((token) => claimed.add(token.name));
        return { title: group.title, rows };
    });

    const rest = tokens.filter((token) => !claimed.has(token.name));
    if (rest.length > 0) sections.push({ title: labels.other, rows: rest });

    return (
        <div className="docs-foundation">
            <FoundationSource tokens={tokens} />
            <table className="docs-foundation-table docs-foundation-roles">
                <thead>
                    <tr>
                        {/* Colonne de la pastille : décorative, son en-tête reste vide. */}
                        <td />
                        <th scope="col">{labels.token}</th>
                        <th scope="col">{labels.usage}</th>
                        <th scope="col">{labels.value}</th>
                    </tr>
                </thead>
                {sections.filter((section) => section.rows.length > 0).map((section) => (
                    <tbody key={section.title}>
                        <tr className="docs-foundation-table__group">
                            <th colSpan={4} scope="rowgroup">{section.title}</th>
                        </tr>
                        {section.rows.map((token) => (
                            <tr key={token.name}>
                                <td className="docs-foundation-roles__swatch-cell">
                                    <span
                                        aria-hidden="true"
                                        className="docs-foundation__swatch"
                                        style={{ backgroundColor: `hsl(var(${token.name}))` }} />
                                </td>
                                <td className="docs-foundation__mono docs-foundation__strong">{token.name}</td>
                                <td className="docs-foundation-roles__usage">{usage[token.name]}</td>
                                <td className="docs-foundation__mono docs-foundation__muted">
                                    <span className="docs-foundation-roles__ref">{referenceOf(token.value)}</span>
                                    {token.darkValue && (
                                        <span className="docs-foundation-roles__ref">
                                            <span className="docs-foundation__tag">{labels.dark}</span>
                                            {referenceOf(token.darkValue)}
                                        </span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                ))}
            </table>
        </div>
    );
};

export default ColorRoles;
