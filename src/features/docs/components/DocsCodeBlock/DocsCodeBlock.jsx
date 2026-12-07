'use client';

// Importation des modules
import { highlight } from '@/utils/highlight/highlight';
import CopyButton from '../CopyButton/CopyButton';
import './DocsCodeBlock.scss';

// =================================================================
// DOCS CODE BLOCK — bloc de code coloré et copiable
// =================================================================
// Surface unique d'affichage de code de la documentation : elle sert le code GÉNÉRÉ du
// playground, le code FIGÉ des exemples du registry et les blocs ``` des pages MDX. Les
// trois se ressemblent à l'écran parce qu'ils se ressemblent dans l'intention — c'est du
// code à copier.
//
// Modèle : `.snippet` de design-system/project/ds/tables.html (§6.4 de l'architecture de
// la refonte) — surface sombre dans les deux thèmes, bouton de copie en haut à droite,
// légende (nom de fichier) seulement quand l'appelant en donne une. Un bloc ``` du MDX
// n'en a pas : la langue reste un attribut `data-lang`, utile au débogage, pas un libellé.
//
// La coloration passe par src/utils/highlight/, qui tourne AU RUNTIME. C'est une
// contrainte, pas un choix par défaut : le code du playground n'existe pas au build,
// il est sérialisé depuis l'état courant des contrôles à chaque changement.

/**
 * Displays a code snippet, highlighted and copyable.
 *
 * @param {Object} props - Component props.
 * @param {string} props.code - The snippet to display.
 * @param {string} [props.lang='jsx'] - Language hint handed to `highlight()`.
 * @param {string} [props.caption] - Optional caption (usually a file name) shown in a bar
 *   above the code. Without it, the copy button floats over the top-right corner.
 * @param {string} [props.copyLabel] - Accessible name of the copy button.
 * @returns {JSX.Element} The rendered code block.
 */
const DocsCodeBlock = ({ code, lang = 'jsx', caption, copyLabel }) => (
    <figure className="doc-code" data-lang={lang}>
        {caption && <figcaption className="doc-code__caption">{caption}</figcaption>}

        {/* Hors de la légende : le bouton garde la même place, qu'il y ait une légende ou
            non (cf. DocsCodeBlock.scss). */}
        <CopyButton code={code} label={copyLabel} />

        <pre className="doc-code__pre">
            {/* Le HTML injecté est produit localement par highlight() à partir d'un code
                que nous générons ou que nous lisons dans notre propre dépôt : aucune
                entrée utilisateur n'y transite. highlight() échappe par ailleurs les cinq
                caractères sensibles de tout ce qu'il ne reconnaît pas comme jeton — même
                motif et même justification que TableSnippetReveal.jsx. */}
            <code dangerouslySetInnerHTML={{ __html: highlight(code, lang) }} />
        </pre>
    </figure>
);

export default DocsCodeBlock;
