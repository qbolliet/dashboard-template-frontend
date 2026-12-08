// Importation des modules
import { inkFor, selectTokens, shortName } from '../../utils/globalTokens';
import FoundationSource from './FoundationSource';
import './Foundations.scss';

// =================================================================
// COLOR SCALE — une ou plusieurs rampes de primitives de couleur
// =================================================================
// Server Component. Chaque marche est peinte en `hsl(var(--token))` et porte son nom et son
// triplet HSL, lus dans docs/__tokens-global__.json.
//
// DEUX FACES PAR MARCHE. Le triplet affiché doit être celui du thème où la marche est vue.
// Une primitive qui bascule (l'échelle de gris s'inverse en sombre) reçoit donc une face
// claire et une face sombre, chacune avec son encre. Les tokens
// --docs-foundation-face-light / -dark (./_colors.scss) n'en laissent voir qu'une, selon le
// `[data-theme]` le plus proche : la planche reste juste dans un cadre au thème local.

const PRIMITIVE_FILES = 'src/styles/globals/primitives/';

/**
 * One face of a ramp step: its short name and HSL triplet, inked for contrast.
 *
 * @param {Object} props - Component props.
 * @param {string} props.label - Short step name, e.g. `'200'`.
 * @param {string} props.triplet - HSL triplet shown and used to pick the ink.
 * @param {('light'|'dark')} [props.face] - Theme the face belongs to; none for a step
 *   identical in both themes.
 * @returns {JSX.Element} The rendered face.
 */
const StepFace = ({ label, triplet, face }) => (
    <span className="docs-foundation-scale__face" data-face={face} data-ink={inkFor(triplet)}>
        <span className="docs-foundation-scale__step">{label}</span>
        <span className="docs-foundation-scale__value">{triplet}</span>
    </span>
);

/**
 * Ramps of primitive colour tokens.
 *
 * @param {Object} props - Component props.
 * @param {(string|string[])} [props.match] - Name prefixes or exact names of a single,
 *   unlabelled ramp. Ignored when `rows` is given.
 * @param {Array<{label: string, match: (string|string[])}>} [props.rows] - Several labelled
 *   ramps, aligned on the same columns.
 * @returns {JSX.Element} The rendered ramps.
 */
const ColorScale = ({ match, rows }) => {
    const ramps = (rows ?? [{ match }]).map((row) => ({
        label: row.label,
        patterns: row.match,
        tokens: selectTokens(row.match, { file: PRIMITIVE_FILES, kind: 'color' }),
    }));

    // Colonnes communes à toutes les rampes : une rampe courte laisse des cases vides
    // plutôt que d'élargir ses marches, et les paliers restent alignés d'une ligne à l'autre.
    const columns = Math.max(1, ...ramps.map((ramp) => ramp.tokens.length));

    return (
        <div className="docs-foundation docs-foundation-scale" style={{ '--docs-foundation-columns': String(columns) }}>
            <FoundationSource tokens={ramps.flatMap((ramp) => ramp.tokens)} />
            {ramps.map((ramp) => (
                <div className="docs-foundation-scale__row" key={ramp.label ?? 'ramp'}>
                    {ramp.label && <p className="docs-foundation-scale__label">{ramp.label}</p>}
                    <ol className="docs-foundation-scale__ramp" role="list">
                        {ramp.tokens.map((token) => {
                            const label = shortName(token.name, ramp.patterns);

                            return (
                                <li
                                    className="docs-foundation-scale__swatch"
                                    key={token.name}
                                    style={{ backgroundColor: `hsl(var(${token.name}))` }}
                                    title={token.name}
                                >
                                    {token.dark ? (
                                        <>
                                            <StepFace face="light" label={label} triplet={token.light} />
                                            <StepFace face="dark" label={label} triplet={token.dark} />
                                        </>
                                    ) : (
                                        <StepFace label={label} triplet={token.light} />
                                    )}
                                </li>
                            );
                        })}
                    </ol>
                </div>
            ))}
        </div>
    );
};

export default ColorScale;
