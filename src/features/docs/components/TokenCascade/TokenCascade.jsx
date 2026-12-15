// Importation des modules
import { VisuallyHidden } from '@/components/common';
import { interpolate } from '@/utils/i18n/interpolate';
import './TokenCascade.scss';

// =================================================================
// TOKEN CASCADE — le schéma des quatre niveaux, en HTML
// =================================================================
// Illustre la cascade de tokens. Volontairement un composant et non un
// bloc de code ASCII : un schéma dessiné en caractères ne suit pas le thème, ne se
// réagence pas sur petit écran, et ne peut pas lier les fichiers qu'il nomme.
//
// PAS DE 'use client' : rien n'y est interactif. La page de documentation reste un
// Server Component de bout en bout, et ce schéma ne coûte pas un octet de JavaScript.
//
// Les exemples ci-dessous sont RÉELS, relevés dans le dépôt — un schéma de documentation
// illustré par des valeurs inventées se périme sans que rien ne le signale. Ils sont
// vérifiables dans la référence des tokens, qui est générée depuis ces mêmes fichiers.

/** Structure of the four levels, top (most general) to bottom (most specific). */
const LEVELS = [
    {
        level: 1,
        scope: 'src/styles/globals/primitives/colors.scss',
        example: '--color-primary-500: 209 79% 24%;',
    },
    {
        level: 2,
        scope: 'src/styles/globals/tokens/semantic-colors.scss + typography.scss',
        example: '--color-text-primary: var(--color-gray-900);',
    },
    {
        level: 3,
        scope: 'src/features/[feature]/_tokens.scss + _colors.scss',
        example: '--header-control-size: 2.25rem;',
    },
    {
        level: 4,
        scope: 'src/features/[feature]/components/[Component]/_tokens.scss',
        example: '--topbar-toggle-size: var(--nav-toggle-size);',
    },
];

/**
 * Four-level diagram of the token cascade.
 *
 * Le texte du schéma est du contenu de la page : il arrive en props depuis le MDX, dans
 * la langue de la page, comme celui des autres planches. Seuls les chemins et les
 * exemples, identiques dans toutes les langues, vivent ici.
 *
 * @param {Object} props - Component props.
 * @param {Array<{title: string, note: string}>} props.levels - Title and note of each
 *   level, in the order of the cascade.
 * @param {Object} props.labels - Captions of the diagram.
 * @param {string} props.labels.diagram - Accessible name of the list.
 * @param {string} props.labels.level - Spoken prefix of a level, with a `{level}` hole.
 * @returns {JSX.Element} The rendered diagram.
 */
const TokenCascade = ({ levels, labels }) => (
    <ol className="token-cascade" aria-label={labels.diagram}>
        {LEVELS.map((entry, index) => (
            <li className="token-cascade__level" key={entry.level}>
                <p className="token-cascade__heading">
                    <span className="token-cascade__badge" aria-hidden="true">{entry.level}</span>
                    <strong className="token-cascade__title">
                        {/* La pastille porte le numéro à l'œil, mais elle est
                            aria-hidden : ce rappel le redonne à la synthèse vocale. */}
                        <VisuallyHidden>{interpolate(labels.level, { level: entry.level })}</VisuallyHidden>
                        {levels[index].title}
                    </strong>
                </p>

                <p className="token-cascade__scope"><code>{entry.scope}</code></p>
                <p className="token-cascade__note">{levels[index].note}</p>
                <p className="token-cascade__example"><code>{entry.example}</code></p>
            </li>
        ))}
    </ol>
);

export default TokenCascade;
