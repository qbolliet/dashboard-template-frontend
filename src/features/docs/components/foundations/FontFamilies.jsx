// Importation des modules
import './Foundations.scss';

// =================================================================
// FONT FAMILIES — les polices, une carte chacune
// =================================================================
// Server Component. Les familles ne sont PAS des tokens globaux : typography.scss n'en
// déclare aucune, pour ne jamais toucher à la police d'un site hôte. Leur nom, leur token et
// leurs graisses arrivent donc en props depuis la page MDX.
//
// Une famille sans `mono` est rendue dans la police HÉRITÉE, celle de la page : l'aperçu
// montre ainsi ce que les composants affichent réellement. Une famille `mono` est rendue
// en --docs-font-mono, la police du code de la documentation.

/**
 * Cards presenting the font families.
 *
 * @param {Object} props - Component props.
 * @param {Array<Object>} props.families - One entry per family.
 * @param {string} props.families[].name - Family name, e.g. `'Inter'`.
 * @param {string} props.families[].category - Short caption, e.g. `'Sans-serif · interface'`.
 * @param {string} props.families[].token - Custom property that carries it.
 * @param {number[]} [props.families[].weights] - Weights shown as chips.
 * @param {string} props.families[].sample - Sample sentence.
 * @param {boolean} [props.families[].mono=false] - Render in the documentation's code font.
 * @returns {JSX.Element} The rendered cards.
 */
const FontFamilies = ({ families }) => (
    <ul className="docs-foundation-grid docs-foundation-families" role="list">
        {families.map((family) => (
            <li
                className="docs-foundation-card docs-foundation-family"
                data-mono={family.mono ? '' : undefined}
                key={family.name}
            >
                <p className="docs-foundation__head">
                    <span>{family.category}</span>
                    <span>{family.token}</span>
                </p>
                <div className="docs-foundation-family__body">
                    <p aria-hidden="true" className="docs-foundation-family__glyph">Aa</p>
                    <p className="docs-foundation-family__name">{family.name}</p>
                    {family.weights?.length > 0 && (
                        <ul className="docs-foundation-family__weights" role="list">
                            {family.weights.map((weight) => <li key={weight}>{weight}</li>)}
                        </ul>
                    )}
                    <p className="docs-foundation-family__sample">{family.sample}</p>
                </div>
            </li>
        ))}
    </ul>
);

export default FontFamilies;
