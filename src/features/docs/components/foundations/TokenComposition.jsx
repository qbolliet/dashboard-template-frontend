// Importation des modules
import { selectTokens, shortName } from '../../utils/globalTokens';
import './Foundations.scss';

// =================================================================
// TOKEN COMPOSITION — une carte composée uniquement de tokens globaux
// =================================================================
// Server Component. Une carte typique (titre, étiquettes, texte, actions) et, à côté, la
// liste des tokens qui la dessinent avec leur valeur.
//
// UNE SEULE SOURCE pour l'aperçu et la liste : la constante LAYOUT est appliquée en style
// sur la carte ET affichée dans la liste. La liste ne peut donc pas annoncer un token que la
// carte n'utilise pas. Les valeurs affichées viennent de docs/__tokens-global__.json.

/** Tokens applied to the sample card, with the CSS property they drive. */
const LAYOUT = [
    { property: 'padding', style: 'padding', token: '--spacing-3xl' },
    { property: 'gap', style: 'gap', token: '--spacing-xl' },
    { property: 'border-radius', style: 'borderRadius', token: '--border-radius-lg' },
    { property: 'box-shadow', style: 'boxShadow', token: '--shadow-md' },
    { property: 'transition', style: 'transitionDuration', token: '--transition-fast' },
];

/**
 * Sample card built from global tokens only, listed beside it with their values.
 *
 * @param {Object} props - Component props.
 * @param {string} props.title - Card title.
 * @param {string[]} [props.tags=[]] - Short labels under the title.
 * @param {string} props.body - Card paragraph.
 * @param {string[]} [props.actions=[]] - Action texts, the first one styled as primary.
 * @param {Object} props.labels - Fixed words, in the page's language.
 * @param {string} props.labels.tokens - Title of the token list.
 * @returns {JSX.Element} The rendered composition.
 */
const TokenComposition = ({ title, tags = [], body, actions = [], labels }) => {
    const values = Object.fromEntries(
        selectTokens(LAYOUT.map((entry) => entry.token)).map((token) => [token.name, token]),
    );
    const style = Object.fromEntries(LAYOUT.map((entry) => [entry.style, `var(${entry.token})`]));

    return (
        <div className="docs-foundation-composition">
            <aside className="docs-foundation-composition__side">
                <p className="docs-foundation-composition__label">{labels.tokens}</p>
                <dl className="docs-foundation-composition__list">
                    {LAYOUT.map((entry) => {
                        const token = values[entry.token];
                        // Valeur la plus courte : px pour une longueur, littéral pour une durée.
                        // Les ombres ont une valeur trop longue pour la liste : le nom suffit.
                        const shown = token && token.kind !== 'shadow' ? (token.px ?? token.light) : null;

                        return (
                            <div key={entry.property}>
                                <dt>{entry.property}</dt>
                                <dd>
                                    {shortName(entry.token, ['--spacing-', '--border-radius-', '--shadow-', '--transition-'])}
                                    {shown && <span className="docs-foundation__muted"> · {shown}</span>}
                                </dd>
                            </div>
                        );
                    })}
                </dl>
            </aside>
            <article className="docs-foundation-composition__card" style={style}>
                <p className="docs-foundation-composition__title">{title}</p>
                {tags.length > 0 && (
                    <ul className="docs-foundation-composition__tags" role="list">
                        {tags.map((tag) => <li key={tag}>{tag}</li>)}
                    </ul>
                )}
                <p className="docs-foundation-composition__body">{body}</p>
                {actions.length > 0 && (
                    <p className="docs-foundation-composition__actions">
                        {actions.map((action, index) => (
                            <span
                                className="docs-foundation-composition__action"
                                data-primary={index === 0 ? '' : undefined}
                                key={action}
                            >
                                {action}
                            </span>
                        ))}
                    </p>
                )}
            </article>
        </div>
    );
};

export default TokenComposition;
