// Importation des modules
import './Foundations.scss';

// =================================================================
// THEME COMPARISON — le même bloc en thème clair et en thème sombre
// =================================================================
// Server Component. Deux cadres côte à côte, chacun au `data-theme` FIXÉ. Le bloc qu'ils
// contiennent n'écrit que des rôles sémantiques (surface, texte, primaire…) : c'est la
// cascade elle-même qui le redessine dans chaque cadre, quel que soit le thème de la page.
// Aucune couleur n'y est écrite en dur, contrairement à une maquette dessinée deux fois.

const THEMES = ['light', 'dark'];

/**
 * Side-by-side rendering of one sample block in the light and the dark theme.
 *
 * @param {Object} props - Component props.
 * @param {string} props.title - Title of the sample block.
 * @param {string} props.text - One sentence under the title.
 * @param {string} props.chip - Caption of the primary colour chip.
 * @param {string} props.action - Text of the sample action.
 * @param {Object} props.labels - Frame captions, in the page's language.
 * @param {string} props.labels.light - Caption of the light frame.
 * @param {string} props.labels.dark - Caption of the dark frame.
 * @returns {JSX.Element} The two frames.
 */
const ThemeComparison = ({ title, text, chip, action, labels }) => (
    <div className="docs-foundation-themes">
        {THEMES.map((theme) => (
            <figure className="docs-foundation-card docs-foundation-themes__card" key={theme}>
                <figcaption className="docs-foundation__head">
                    <span>{labels[theme]}</span>
                    <span>[data-theme=&quot;{theme}&quot;]</span>
                </figcaption>
                <div className="docs-foundation-themes__stage" data-theme={theme}>
                    <div className="docs-foundation-themes__sample">
                        <p className="docs-foundation-themes__title">{title}</p>
                        <p className="docs-foundation-themes__text">{text}</p>
                        <p className="docs-foundation-themes__chip">
                            <span aria-hidden="true" className="docs-foundation-themes__dot" />
                            {chip}
                        </p>
                        {/* Un simple libellé à l'allure de bouton : un vrai <button> sans
                            action serait annoncé comme activable. */}
                        <span className="docs-foundation-themes__action">{action}</span>
                    </div>
                </div>
            </figure>
        ))}
    </div>
);

export default ThemeComparison;
