// Importation des modules
import { sourceFiles } from '../../utils/globalTokens';

// =================================================================
// FOUNDATION SOURCE — fichier d'origine des valeurs d'une planche
// =================================================================
// Ligne discrète en tête de planche : elle dit où les valeurs affichées sont déclarées,
// donc où les modifier. Rendue par les planches elles-mêmes, jamais par une page MDX.

/**
 * Caption naming the files a plate's tokens are declared in.
 *
 * @param {Object} props - Component props.
 * @param {Array<Object>} props.tokens - Token records shown by the plate.
 * @returns {(JSX.Element|null)} The caption, or nothing when no token is shown.
 */
const FoundationSource = ({ tokens }) => {
    const files = sourceFiles(tokens);
    if (files.length === 0) return null;

    return <p className="docs-foundation__source">{files.join(' · ')}</p>;
};

export default FoundationSource;
