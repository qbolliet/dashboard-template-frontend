// Importation des modules
import path from 'node:path';

// =================================================================
// CONTENT SOURCE — du champ `source` d'un nœud au fichier à rendre
// =================================================================
// Une page de type `content` déclare dans le manifeste le fichier Markdown (.md) ou MDX
// (.mdx) qui porte son texte, RELATIF à config/content/ — le dossier qui accueille déjà
// home.json : tout le contenu rédigé du site vit au même endroit, à côté du manifeste.
//
// Le chemin est relu ici plutôt que fait confiance : le schéma du manifeste en interdit
// déjà les formes dangereuses (absolu, `..`), mais ce module est le dernier rempart avant
// une lecture de fichier, et un manifeste peut être chargé sans être validé (dev).
//
// Le FORMAT découle de l'extension, et c'est un vrai choix pour l'auteur :
//   .md  → CommonMark + GFM (tableaux, listes de tâches…). Aucun JSX, aucune expression :
//          un `<` ou une accolade s'écrivent tels quels. Le bon défaut pour du texte.
//   .mdx → Markdown + JSX : les composants de contentComponents.jsx s'y utilisent sans
//          import. En contrepartie, `<`, `{` et les liens `<https://…>` y sont du code.

/** Folder that holds the site's written content, relative to the project root. */
export const CONTENT_DIR = path.join('config', 'content');

// Extension → option `format` de @mdx-js/mdx.
const FORMATS = { '.md': 'md', '.mdx': 'mdx' };

/**
 * Resolves the `source` of a `content` node to an absolute file and a parse format.
 *
 * @param {string} source - Path relative to config/content/, e.g. 'pages/about.fr.md'.
 * @param {string} [root=process.cwd()] - Project root. Next runs from it, in `next dev`
 *   as in `next build`; tests pass a fixed one.
 * @returns {{file: string, format: ('md'|'mdx')}} The file to read and how to parse it.
 * @throws {Error} When the path leaves config/content/ or has another extension.
 */
export const resolveContentSource = (source, root = process.cwd()) => {
    const base = path.resolve(root, CONTENT_DIR);
    const file = path.resolve(base, String(source));

    // `path.resolve` absorbe les `..` et les chemins absolus : on compare donc le
    // RÉSULTAT au dossier racine, ce qui couvre toutes les formes d'évasion d'un coup.
    if (!file.startsWith(base + path.sep)) {
        throw new Error(`[content] « ${source} » sort de ${CONTENT_DIR} : écrivez un chemin relatif à ce dossier.`);
    }

    const format = FORMATS[path.extname(file)];

    if (!format) {
        throw new Error(`[content] « ${source} » : extension non prise en charge (attendu : .md ou .mdx).`);
    }

    return { file, format };
};
