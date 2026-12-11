#!/usr/bin/env node

// =================================================================
// EJECT — repartir d'un site vierge
// =================================================================
// Le dépôt template porte deux surfaces servies l'une OU l'autre par Next, selon la
// variable `SURFACE` (cf. le bloc SURFACES de next.config.ts) : le site piloté par le
// manifeste (src/app/(site)/, fichiers `*.site.jsx`, `npm run dev`) et la documentation
// du template (src/app/(docs)/, fichiers `*.docs.jsx`, `npm run dev:docs`). Les deux
// sont déjà à la racine : rien n'est à déplacer. Ce qu'un consommateur du template doit
// faire en partant, c'est retirer ce qui documente le TEMPLATE et repartir d'un site
// vierge — un manifeste minimal (accueil + « À propos ») à la place de l'arbre de
// démonstration. C'est l'objet de ce script, exécuté une fois, qui laisse un diff git
// relisible.
//
// UN SEUL MODE : la documentation du template part toujours. Le texte qu'un projet veut
// publier (méthodologie, sources, mentions légales) s'écrit dans le site lui-même, en
// pages de type `content` (Markdown ou MDX, cf. src/page-templates/components/ContentPage/)
// — même navigation, même recherche, mêmes langues, un seul déploiement. Le détail par
// dossier est dans docs/content/fr/tutorials/start-from-template.mdx.
//
// CONTRAINTE DE CONCEPTION : aucune dépendance, et CommonJS comme les autres scripts/*.js
// — le script doit tourner sur un dépôt fraîchement cloné, AVANT `npm install`.
//
// PRINCIPE DE DÉFAILLANCE : chaque remplacement de texte déclare la chaîne qu'il attend
// et ÉCHOUE BRUYAMMENT si elle a disparu. Un script d'eject qui « fait de son mieux » en
// silence pourrit sans qu'on le sache ; celui-ci casse la CI (cf. le job `eject` de
// .github/workflows/verify.yml) au premier renommage qui le concerne.
//
// ÉCHEC SANS DÉGÂT : toute la suite d'opérations est d'abord déroulée À BLANC, motifs
// compris, avant la première écriture. Un motif périmé arrête donc le script avec l'arbre
// intact, jamais au milieu d'un dépôt à moitié éjecté.
//
// FINS DE LIGNE : un clone Windows (`core.autocrlf=true`) écrit des CRLF, et les motifs
// contiennent des `\n`. Le script lit tout en LF, compare en LF et restitue l'EOL
// d'origine de chaque fichier à l'écriture. Le .gitattributes du dépôt (`eol=lf`) évite
// déjà la situation ; cette tolérance couvre les copies qui l'ont précédé.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const PROJECT_ROOT = path.join(__dirname, '..');

// =================================================================
// Analyse des options
// =================================================================

const argv = process.argv.slice(2);
const options = {
    yes: argv.includes('--yes') || argv.includes('-y'),
    force: argv.includes('--force'),
    dryRun: argv.includes('--dry-run'),
    help: argv.includes('--help') || argv.includes('-h'),
};

const HELP = `
Usage: node scripts/eject.js [options]

Starts over from a blank site: the demo tree of config/site.config.json is replaced
with a minimal manifest (home + "About") and kept as
config/site.config.example.json. The template's documentation is removed: the
repository only serves the site, at the root (\`npm run dev\`, port 3000). To publish
your own text (methodology, sources…), add pages of type \`content\` to the manifest:
the "About" page of the minimal manifest is one example.

One-off, irreversible operation — the script deletes itself at the end. It also removes
what only concerns the template: CHANGELOG and CONTRIBUTING, working notes
(docs-internal/, RECETTE_*, PROMPTS_*, DOCS_REFONTE_*…), the assets/ folder if nothing
refers to it, and the \`eject\` CI job.

Options
  --dry-run     Runs the whole operation without writing anything: every replacement
                pattern is checked and every deletion is listed. This is the form used
                in CI to detect that a rename has put this script out of sync. (A real
                run always starts with this dry pass.)
  -y, --yes     Does not wait for confirmation.
  --force       Does not require a clean git tree.
  -h, --help    Shows this help.

What is kept or removed, folder by folder, and the full procedure: the
"Partir du template" guide (docs/content/fr/tutorials/start-from-template.mdx).
`;

// =================================================================
// Journal et opérations de fichiers
// =================================================================
// Toutes les opérations passent par cette couche, qui sert DEUX passes identiques :
//   • une passe « à blanc » (`simulating`), qui ne touche pas au disque : elle tient à
//     jour un état virtuel (renommages, contenus réécrits, suppressions) et vérifie
//     chaque motif contre cet état. C'est ce qu'exécute `--dry-run`, et c'est aussi le
//     CONTRÔLE PRÉALABLE de toute exécution réelle : un motif périmé fait échouer le
//     script avant la première écriture, jamais au milieu d'un arbre à moitié éjecté ;
//   • la passe réelle, qui exécute les mêmes appels pour de bon.
// Une seule suite d'opérations pour les deux : la simulation ne peut donc pas diverger de
// ce que la passe réelle fera.

const performed = [];

// Vrai pendant la passe à blanc : plus rien n'est écrit, tout est consigné en mémoire.
let simulating = options.dryRun;

// Vrai pendant le contrôle préalable d'une exécution réelle : les lignes du journal sont
// comptées mais pas affichées (elles le seront à la passe réelle).
let quiet = false;

// Fin de ligne des fichiers CRÉÉS par le script, fixée une fois pour toutes dans main()
// d'après package.json : un dépôt en CRLF ne reçoit pas de fichiers en LF, et réciproquement.
let projectEol = '\n';

// Renommages EN ATTENTE (destination → source). Sans eux, la passe à blanc échouerait sur
// le premier fichier qu'une opération précédente aurait dû renommer.
const virtualMoves = new Map();

// Contenus déjà réécrits ou créés, par chemin relatif exprimé APRÈS les renommages.
// Sans eux, un motif qui s'applique au RÉSULTAT d'un remplacement précédent (deux `patch`
// sur le même fichier) serait vérifié contre l'original, et la simulation mentirait.
const virtualFiles = new Map();

// Chemins relatifs supprimés pendant la passe à blanc (fichiers ou dossiers).
const virtualRemoved = [];

// Chemins relatifs supprimés pendant la passe en cours, quelle qu'elle soit : les contrôles
// qui parcourent l'arbre (cf. survivingTextFiles) n'ont pas à lire ce qui n'existera plus.
const removedPaths = [];

// Avertissements non bloquants, rappelés à la fin de l'exécution.
const warnings = [];

/** Prints a step line. */
const log = (verb, detail) => {
    performed.push(`${verb} ${detail}`);
    if (!quiet) console.log(`  ${verb.padEnd(11)} ${detail}`);
};

/** Absolute path of a project-relative path. */
const abs = (relative) => path.join(PROJECT_ROOT, relative);

/**
 * Tells whether a project-relative path lies under (or is) one of the given prefixes.
 *
 * @param {string} relative - Project-relative path, with forward slashes.
 * @param {string[]} prefixes - Project-relative files or directories.
 * @returns {boolean} True when `relative` equals a prefix or sits below one.
 */
const isUnder = (relative, prefixes) =>
    prefixes.some((prefix) => relative === prefix || relative.startsWith(`${prefix}/`));

/**
 * Absolute path of a project-relative path, resolved through the pending renames.
 *
 * @param {string} relative - Project-relative path, expressed AFTER the renames.
 * @returns {string} The absolute path where the file actually sits right now.
 */
function locate(relative) {
    if (!simulating) return abs(relative);

    for (const [to, from] of virtualMoves) {
        if (relative === to) return abs(from);
        if (relative.startsWith(`${to}/`)) return abs(from + relative.slice(to.length));
    }

    return abs(relative);
}

/**
 * Maps a path as it sits on disk to the path it will have once the pending renames apply.
 *
 * @param {string} relative - Project-relative path on disk.
 * @returns {string} The same path after the renames (identity outside the simulation).
 */
function afterMoves(relative) {
    for (const [to, from] of virtualMoves) {
        if (relative === from) return to;
        if (relative.startsWith(`${from}/`)) return to + relative.slice(from.length);
    }

    return relative;
}

/**
 * Tells whether a project-relative path exists, simulation included.
 *
 * @param {string} relative - Project-relative path, expressed AFTER the renames.
 * @returns {boolean} True when the file or directory is (or will be) there.
 */
function exists(relative) {
    if (!simulating) return fs.existsSync(abs(relative));
    if (virtualFiles.has(relative)) return true;
    if (isUnder(relative, virtualRemoved)) return false;

    return fs.existsSync(locate(relative));
}

/**
 * Fails the whole run with a message.
 *
 * @param {string} message - What went wrong, and what to do about it.
 */
function fail(message) {
    console.error(`\neject: ${message}\n`);
    process.exit(1);
}

/**
 * Detects the dominant line ending of a text.
 *
 * @param {string} raw - Raw file content.
 * @returns {'\r\n' | '\n'} CRLF when it outnumbers bare LF, LF otherwise.
 */
function detectEol(raw) {
    const crlf = (raw.match(/\r\n/g) || []).length;
    const lf = (raw.match(/\n/g) || []).length - crlf;

    return crlf > lf ? '\r\n' : '\n';
}

/**
 * Reads a text file, normalised to LF.
 *
 * The whole script works in LF: patterns are written with `\n`, and a Windows clone
 * (`core.autocrlf=true`) puts `\r\n` in the files. Content is therefore normalised on
 * read and the original line ending is RESTORED on write (see writeText), so the git
 * diff only holds the lines actually changed. A file with mixed line endings is brought
 * back to its dominant one.
 *
 * @param {string} relative - Project-relative path, expressed AFTER the renames.
 * @returns {{ text: string, eol: '\r\n' | '\n' }} The LF-normalised content and its original EOL.
 */
function readText(relative) {
    const virtual = virtualFiles.get(relative);
    if (virtual) return virtual;

    const raw = fs.readFileSync(locate(relative), 'utf8');

    return { text: raw.replace(/\r\n/g, '\n'), eol: detectEol(raw) };
}

/**
 * Writes an LF-normalised text with the given line ending, creating parent directories.
 *
 * @param {string} relative - Project-relative path, expressed AFTER the renames.
 * @param {string} text - Content, with `\n` line endings.
 * @param {'\r\n' | '\n'} eol - Line ending to put back on disk.
 */
function writeText(relative, text, eol) {
    if (simulating) {
        virtualFiles.set(relative, { text, eol });
        return;
    }

    fs.mkdirSync(path.dirname(abs(relative)), { recursive: true });
    fs.writeFileSync(abs(relative), eol === '\r\n' ? text.replace(/\n/g, '\r\n') : text, 'utf8');
}

/**
 * Renames a file or directory, creating the destination's parent as needed.
 *
 * @param {string} from - Project-relative source path.
 * @param {string} to - Project-relative destination path.
 */
function move(from, to) {
    if (!exists(from)) fail(`${from} not found — has the repository already been ejected?`);
    log('renamed', `${from} → ${to}`);

    if (simulating) {
        virtualMoves.set(to, from);
        return;
    }

    fs.mkdirSync(path.dirname(abs(to)), { recursive: true });
    fs.renameSync(abs(from), abs(to));
}

/**
 * Deletes a file or directory, recursively. Silent when already absent: generated
 * artefacts (public/r/, docs/__docs__.js…) are not there in a repository never run.
 *
 * @param {string} target - Project-relative path.
 */
function remove(target) {
    if (!exists(target)) return;
    log('removed', target);
    removedPaths.push(target);

    if (simulating) {
        virtualRemoved.push(target);
        for (const key of [...virtualFiles.keys()]) {
            if (isUnder(key, [target])) virtualFiles.delete(key);
        }
        return;
    }

    fs.rmSync(abs(target), { recursive: true, force: true });
}

/**
 * Deletes a path that MUST be there: its absence means the template changed under the
 * script, which has to be updated rather than silently skip the step.
 *
 * @param {string} target - Project-relative path.
 */
function removeExisting(target) {
    if (!exists(target)) fail(`${target} not found — update scripts/eject.js.`);
    remove(target);
}

/**
 * Writes a new file (or replaces one), creating its parent directory as needed.
 *
 * @param {string} target - Project-relative path.
 * @param {string} content - Full file content, in LF; converted to the repository's EOL.
 */
function write(target, content) {
    log('wrote', target);
    writeText(target, content.replace(/\r\n/g, '\n'), projectEol);
}

/**
 * Builds the error message of a replacement whose search string is gone.
 *
 * @param {string} target - Project-relative path.
 * @param {string} search - The missing literal.
 * @param {'\r\n' | '\n'} eol - Original line ending of the file.
 * @returns {string} The message, which names CRLF when the file uses it.
 */
function patternMissing(target, search, eol) {
    const crlf =
        eol === '\r\n'
            ? `\nThis file uses CRLF (Windows line endings): the script normalises them to LF ` +
              `before comparing, so that is NOT the cause — the content really has changed.\n`
            : '';

    return (
        `pattern not found in ${target}:\n\n${search}\n${crlf}\n` +
        'The file has changed since scripts/eject.js was last updated. ' +
        'Fix the script rather than working around this message.'
    );
}

/**
 * Applies ordered literal replacements to a file.
 *
 * Every replacement is CHECKED: the script stops when the searched string is absent.
 * This guarantees that an upstream rename cannot let a silently incomplete eject
 * through. The comparison is made in LF whatever the file's line ending, which is
 * restored on write.
 *
 * @param {string} target - Project-relative path.
 * @param {Array<[string, string]>} replacements - Pairs of exact search and replacement.
 */
function patch(target, replacements) {
    if (!exists(target)) fail(`${target} not found.`);

    const { text, eol } = readText(target);
    let content = text;

    for (const [search, replacement] of replacements) {
        if (!content.includes(search)) fail(patternMissing(target, search, eol));
        content = content.split(search).join(replacement);
    }

    log('updated', target);
    writeText(target, content, eol);
}

/**
 * Applies a custom transformation to a file, for the rare edit that no literal can express.
 *
 * @param {string} target - Project-relative path.
 * @param {(text: string, eol: '\r\n' | '\n') => string} transform - Receives the LF-normalised
 *   content and must call `fail()` itself when its expectations are not met.
 */
function patchWith(target, transform) {
    if (!exists(target)) fail(`${target} not found.`);

    const { text, eol } = readText(target);

    log('updated', target);
    writeText(target, transform(text, eol), eol);
}

/**
 * Replaces a whole block of a file, from a start marker to an end marker, both included.
 *
 * For blocks too long to be copied as a pattern: only their bounds are checked. Those
 * are picked on comment banners, which do not change when the text they frame is
 * edited.
 *
 * @param {string} target - Project-relative path.
 * @param {string} start - Exact text opening the block.
 * @param {string} end - Exact text closing the block, searched after `start`.
 * @param {string} replacement - Text put in place of the whole block.
 */
function replaceBlock(target, start, end, replacement) {
    patchWith(target, (text, eol) => {
        const from = text.indexOf(start);
        if (from === -1) fail(patternMissing(target, start, eol));

        const to = text.indexOf(end, from + start.length);
        if (to === -1) fail(patternMissing(target, end, eol));

        return text.slice(0, from) + replacement + text.slice(to + end.length);
    });
}

/**
 * Reads, transforms and rewrites a JSON file, preserving two-space indentation.
 *
 * @param {string} target - Project-relative path.
 * @param {(value: Object) => Object} transform - Pure transformation of the parsed value.
 */
function patchJson(target, transform) {
    if (!exists(target)) fail(`${target} not found.`);

    const { text, eol } = readText(target);

    let next;
    try {
        next = transform(JSON.parse(text));
    } catch (error) {
        fail(`${target} does not have the expected structure: ${error.message}`);
    }

    log('updated', target);
    writeText(target, `${JSON.stringify(next, null, 2)}\n`, eol);
}

/**
 * Lists the files of a directory as they sit on disk, recursively.
 *
 * @param {string} directory - Project-relative directory.
 * @returns {string[]} Project-relative file paths, sorted.
 */
function listFiles(directory) {
    const files = [];
    const walk = (relative) => {
        for (const entry of fs.readdirSync(abs(relative), { withFileTypes: true })) {
            const child = `${relative}/${entry.name}`;
            if (entry.isDirectory()) walk(child);
            else if (entry.isFile()) files.push(child);
        }
    };
    walk(directory);

    return files.sort();
}

// =================================================================
// Garde-fous
// =================================================================

/**
 * Refuses to run on a dirty working tree, so that `git diff` remains the undo button.
 */
function assertCleanTree() {
    if (options.force || options.dryRun) return;

    let status;
    try {
        status = execFileSync('git', ['status', '--porcelain'], {
            cwd: PROJECT_ROOT,
            encoding: 'utf8',
        });
    } catch {
        // Pas de dépôt git (archive téléchargée) : on ne peut pas offrir de retour
        // arrière, mais on ne peut pas non plus l'exiger. On prévient et on continue.
        console.warn('\neject: no git repository detected — there is no way to roll back.\n');
        return;
    }

    if (status.trim() !== '') {
        fail(
            'the working tree is not clean. Commit or stash your changes first: ' +
            'the git diff is the ONLY way to undo an eject.\n' +
            'Pass --force to ignore this warning.',
        );
    }
}

// Signature du dépôt template : le sélecteur de surface du bloc SURFACES, que l'eject
// retire avec le reste de la documentation.
const TEMPLATE_SURFACE_DEFAULT = 'const SURFACE = process.env.SURFACE ?? "site";';

/**
 * Refuses to run twice.
 */
function assertNotEjected() {
    const config = fs.readFileSync(abs('next.config.ts'), 'utf8');

    if (!config.includes(TEMPLATE_SURFACE_DEFAULT)) {
        fail(
            'next.config.ts no longer selects a surface ' +
            `(\`${TEMPLATE_SURFACE_DEFAULT}\` is missing): this repository has already been ejected.`,
        );
    }
}

/**
 * Refuses unsupported options, saying what to do instead.
 *
 * The template documentation describes a component library (registry, props tables,
 * playgrounds), rarely what a site needs: there is no mode that keeps it. A
 * `--keep-docs` call therefore fails with instructions, rather than silently ejecting.
 */
function assertKnownOptions() {
    if (argv.includes('--keep-docs')) {
        fail(
            'the --keep-docs option does not exist: the template documentation is always removed. ' +
            'Write your own text in the site, as pages of type `content` ' +
            '(see docs/content/fr/tutorials/pages-from-json.mdx).',
        );
    }

    const known = new Set(['--yes', '-y', '--force', '--dry-run', '--help', '-h']);
    const unknown = argv.filter((arg) => !known.has(arg));

    if (unknown.length > 0) fail(`unknown option(s): ${unknown.join(' ')} — see --help.`);
}

/**
 * Asks for confirmation, unless --yes.
 */
function confirm() {
    if (options.yes || options.dryRun) return;

    process.stdout.write('\nContinue? [y/N] ');

    let answer = '';
    try {
        const buffer = Buffer.alloc(8);
        const read = fs.readSync(0, buffer, 0, 8, null);
        answer = buffer.toString('utf8', 0, read).trim().toLowerCase();
    } catch {
        fail('cannot read the confirmation — run again with --yes.');
    }

    if (answer !== 'o' && answer !== 'oui' && answer !== 'y' && answer !== 'yes') {
        console.log('\nCancelled, nothing was changed.\n');
        process.exit(0);
    }
}

// =================================================================
// Contenus écrits par le script
// =================================================================

// Manifeste minimal : le strict nécessaire pour que le site se rende — un accueil et une
// page « À propos ». L'arbre de démonstration est conservé à côté, en .example.json, comme
// exemple travaillé des autres types de page (groupes d'indicateurs, indicateurs).
const MINIMAL_SITE_CONFIG = {
    $schema: './schema/site.schema.json',
    site: {
        title: 'Mon tableau de bord',
        description: {
            fr: 'Description courte du site, reprise par les moteurs de recherche.',
            en: 'Short site description, picked up by search engines.',
        },
        locales: ['fr', 'en'],
        defaultLocale: 'fr',
        localeCountries: { fr: 'FR', en: 'GB' },
    },
    navigation: {
        type: 'sidebar',
        tree: [
            {
                path: '/',
                name: { fr: 'Accueil', en: 'Home' },
                type: 'home',
                description: {
                    fr: "Vue d'ensemble du tableau de bord.",
                    en: 'Dashboard overview.',
                },
            },
            {
                path: '/a-propos',
                name: { fr: 'À propos', en: 'About' },
                type: 'content',
                source: { fr: 'pages/a-propos.fr.md', en: 'pages/a-propos.en.md' },
                description: {
                    fr: 'Présentation du projet et sources des données.',
                    en: 'Project overview and data sources.',
                },
            },
        ],
    },
};

// Accueil minimal : mêmes sections que celui de la démonstration, mais dont chaque lien
// désigne un nœud de MINIMAL_SITE_CONFIG (validate:config le vérifie). Sans cela, le site
// éjecté afficherait les cartes de la démo, pointant vers des pages qui n'existent plus.
const MINIMAL_HOME_CONTENT = {
    _comment: "Contenu rédigé de la page d'accueil. Tout champ de texte accepte une chaîne ou un objet { fr, en }. Chaque `link` est un chemin du manifeste (config/site.config.json), sans préfixe de langue ; `npm run validate:config` échoue s'il ne désigne aucun nœud.",
    hero: {
        title: { fr: 'Mon tableau de bord', en: 'My dashboard' },
        description: {
            fr: "Présentez ici votre jeu de données et ce que le tableau de bord permet d'en tirer.",
            en: 'Introduce your dataset here, and what the dashboard lets people learn from it.',
        },
        ctaButton: {
            text: { fr: 'En savoir plus', en: 'Learn more' },
            link: '/a-propos',
        },
        backgroundImage: '/images/hero/hero-background.svg',
    },
    cards: [
        {
            id: 'a-propos',
            image: '/images/cards/network-nodes.svg',
            title: { fr: 'À propos', en: 'About' },
            description: {
                fr: 'Le projet et les sources des données.',
                en: 'The project and the data sources.',
            },
            link: '/a-propos',
        },
    ],
    cardsSection: {
        cardsPerRow: 2,
        title: { fr: 'Par où commencer ?', en: 'Where to start?' },
        description: {
            fr: 'Les pages à personnaliser en premier',
            en: 'The pages to customise first',
        },
    },
};

// Corps de la page « À propos » du manifeste minimal : une page de type `content` qui
// explique, en s'utilisant elle-même comme exemple, comment rédiger les suivantes. Une par
// langue, pour montrer la forme `{ fr, en }` du champ `source`.
const MINIMAL_CONTENT_PAGES = {
    'config/content/pages/a-propos.fr.md': `## Le projet

Présentez ici votre tableau de bord : ce qu'il mesure, pour qui, et d'où viennent ses
données.

## Rédiger une page comme celle-ci

Cette page est un fichier Markdown, \`config/content/pages/a-propos.fr.md\`, désigné par
le champ \`source\` de son nœud dans \`config/site.config.json\`. Sa version anglaise est
un fichier voisin. Pour ajouter une page de méthodologie ou de mentions légales :

1. écrivez le fichier dans \`config/content/pages/\` ;
2. ajoutez au manifeste un nœud \`"type": "content"\` dont le \`source\` le désigne ;
3. vérifiez avec \`npm run validate:config\`.

Le titre et le chapeau de la page sont le \`name\` et la \`description\` du nœud : le texte
commence à ses titres de niveau 2. Un lien interne s'écrit comme un chemin du manifeste,
sans langue — [retour à l'accueil](/). Un fichier \`.mdx\` accepte en plus les composants
déclarés dans \`src/page-templates/components/ContentPage/contentComponents.jsx\`.
`,
    'config/content/pages/a-propos.en.md': `## The project

Introduce your dashboard here: what it measures, for whom, and where its data comes
from.

## Writing a page like this one

This page is a Markdown file, \`config/content/pages/a-propos.en.md\`, named by the
\`source\` field of its node in \`config/site.config.json\`. Its French version is a
sibling file. To add a methodology or legal notice page:

1. write the file in \`config/content/pages/\`;
2. add a \`"type": "content"\` node to the manifest, whose \`source\` names it;
3. check it with \`npm run validate:config\`.

The page's title and lead are the node's \`name\` and \`description\`: the text starts at
its level-2 headings. An internal link is written as a manifest path, without a language
— [back to the home page](/). An \`.mdx\` file also accepts the components declared in
\`src/page-templates/components/ContentPage/contentComponents.jsx\`.
`,
};

// Pages « content » du manifeste de démonstration : elles partent avec lui. Le manifeste
// conservé en .example.json les désigne encore — c'est un exemple à lire, pas à servir.
const DEMO_CONTENT_PAGES = ['config/content/pages/about.fr.md', 'config/content/pages/about.en.md'];

/**
 * Builds the README left in the consumer's repository.
 *
 * @returns {string} The full README content.
 */
function starterReadme() {
    return `# Mon tableau de bord

Construit à partir de [dashboard-template-frontend](https://github.com/qbolliet/dashboard-template-frontend).
La documentation du template reste consultable en ligne :
<https://qbolliet.github.io/dashboard-template-frontend/>.

## Démarrer

\`\`\`bash
npm install
npm run dev
\`\`\`

Le site est servi sur <http://localhost:3000>.

## Les trois premiers gestes

1. **Décrire vos pages** — \`config/site.config.json\` est le manifeste unique : titre,
   langues, et arbre de navigation. Chaque nœud porte un \`path\` *relatif à son parent*,
   un \`name\`, un \`type\` (\`home\`, \`indicator\`, \`indicator_group\`, \`content\`) et
   d'éventuels \`children\`. Ajouter une page, c'est ajouter un nœud — aucun composant à
   écrire. Une page de texte (méthodologie, sources, mentions légales) est un nœud
   \`content\` dont le \`source\` désigne un fichier Markdown de \`config/content/pages/\`.
   L'arbre de démonstration du template est conservé en
   \`config/site.config.example.json\` comme exemple travaillé.
   Vérifiez le fichier avec \`npm run validate:config\`.

2. **Brancher vos données** — copiez \`.env.example\` en \`.env.local\` et renseignez
   \`NEXT_PUBLIC_API_URL\`. Sans cette variable, l'application tourne sur les fixtures
   en mémoire de \`src/lib/api/fixtures/\` (les données de démonstration du template) :
   c'est un mode de fonctionnement à part entière, pas un repli d'erreur.

3. **Poser votre identité visuelle** — surchargez les primitives de couleur dans
   \`src/styles/globals/primitives/\` ; toute la cascade de tokens en découle.
   \`npm run check:palette\` vérifie la cohérence des deux thèmes.

## Commandes

- \`npm run dev\` — serveur de développement (fixtures en mémoire)
- \`npm run dev:mock\` — serveur de développement contre un vrai endpoint GraphQL local
- \`npm run dev:api\` — serveur de développement contre \`NEXT_PUBLIC_API_URL\`
- \`npm run build\` puis \`npm run start\` — build et serveur de production
- \`npm run build:static\` — export statique (GitHub Pages et consorts) ; renseignez
  \`NEXT_PUBLIC_BASE_PATH\` si le site est servi depuis un sous-chemin
- \`npm run lint\` / \`npm run test\` / \`npm run test:e2e\`
- \`npm run verify\` — la barrière complète, à brancher en CI

Aucun workflow ne déploie le site : la cible (serveur Node, hébergeur statique) est à
votre main. \`.github/workflows/verify.yml\` le construit à chaque push.

## Structure

\`\`\`
config/
├── site.config.json  # Le manifeste : identité, langues, arbre des pages
└── content/          # Le contenu rédigé : accueil (home.json), pages Markdown (pages/)
src/
├── styles/         # Fondations CSS : primitives, tokens sémantiques, typographie
├── components/     # Primitives d'interface atomiques et sans état
├── hooks/          # Hooks React génériques
├── utils/          # Fonctions pures génériques
├── i18n/           # Langues, dictionnaires et formats
├── lib/            # Infrastructure : client API, transports, documents GraphQL
├── features/       # Modules autonomes (navigation, filtre, graphique, tableau…)
├── page-templates/ # Gabarits de page alimentés par le manifeste
└── app/            # Pages et layouts du routeur App
\`\`\`

## Licence

MIT — voir [LICENSE](./LICENSE).
`;
}

// =================================================================
// Les opérations — le manifeste et ses contenus
// =================================================================

/**
 * Replaces the demonstration manifest with a minimal one, keeping the former as an example.
 */
function resetManifest() {
    move('config/site.config.json', 'config/site.config.example.json');
    write('config/site.config.json', `${JSON.stringify(MINIMAL_SITE_CONFIG, null, 2)}\n`);

    // L'accueil de la démo renvoie vers des nœuds de l'arbre de démo, absents du manifeste
    // minimal : on le remplace par un accueil dont chaque lien résout.
    write('config/content/home.json', `${JSON.stringify(MINIMAL_HOME_CONTENT, null, 2)}\n`);

    // Même logique pour les pages de texte : celles de la démo partent, celle du manifeste
    // minimal arrive, une par langue.
    for (const page of DEMO_CONTENT_PAGES) removeExisting(page);
    for (const [target, content] of Object.entries(MINIMAL_CONTENT_PAGES)) write(target, content);
}

/**
 * Removes the site's visual-regression suite, whose baselines picture the demo manifest.
 *
 * The header snapshots show the DEMO tree: against the minimal manifest they would fail
 * on the first run, without signalling any regression. The spec goes with them rather
 * than leaving a test that is red by construction; a consumer rebuilds it on their own
 * chrome (`npm run test:e2e:update`).
 */
function removeDemoBaselines() {
    removeExisting('e2e/site/visual.spec.ts');
    remove('e2e/site/visual.spec.ts-snapshots');
}

// =================================================================
// Les opérations — la surface de documentation
// =================================================================

/**
 * Deletes the whole documentation surface.
 */
function removeDocsSurface() {
    // Routes, interface et feuille de style de la documentation.
    removeExisting('src/app/(docs)');
    removeExisting('src/features/docs');
    removeExisting('src/mdx-components.jsx');
    removeExisting('src/utils/mdx');
    remove('src/styles/pages/_api-table.scss');

    // Contenu, registry et artefacts générés.
    removeExisting('docs');
    removeExisting('registry');
    remove('public/r');

    // Générateurs devenus sans objet.
    remove('scripts/build-docs-index.js');
    remove('scripts/build-props-doc.js');
    remove('scripts/build-tokens-doc.js');
    remove('scripts/build-registry.js');
    remove('scripts/build-inventory.js');
    remove('scripts/check-registry-closure.js');
    remove('scripts/check-registry-closure.test.js');
    remove('scripts/lib');

    // Jeux de démonstration qui n'alimentaient que les playgrounds et les exemples.
    remove('src/features/chart/sources/demoData.js');
    remove('src/features/globe/sources/demoData.js');

    // Déploiement de la documentation du template. La prose propre au template
    // (CHANGELOG, CONTRIBUTING…) est traitée à part, par removeTemplateProse().
    remove('.github/workflows/docs.yml');

    // Tests de bout en bout de la documentation, et le tsconfig de sa surface.
    removeExisting('e2e/docs');
    removeExisting('tsconfig.docs.json');

    // Alias devenus morts, dans les deux fichiers qui les déclarent.
    patchJson('tsconfig.json', (config) => {
        delete config.compilerOptions.paths['@registry/*'];
        delete config.compilerOptions.paths['@docs/*'];
        return config;
    });
    patch('vitest.config.mjs', [
        [
            `      '@registry': path.resolve(__dirname, './registry'),
      '@docs': path.resolve(__dirname, './docs'),
`,
            '',
        ],
        [
            "// Alias alignés sur jsconfig.json (`@/*`, `@config/*`, `@registry/*`, `@docs/*`) :",
            '// Alias alignés sur tsconfig.json (`@/*`, `@config/*`) :',
        ],
    ]);
}

/**
 * Removes the `docs` namespace from every dictionary.
 *
 * The documentation chrome reads its labels from the `docs` namespace of the
 * application dictionaries (src/i18n/dictionaries/). Once the documentation is gone,
 * nothing reads that block: it is removed between its `// <docs>` and `// </docs>`
 * markers, preceding blank line included. A missing marker makes the eject fail
 * (replaceBlock) rather than leave orphan labels behind.
 */
function removeDocsDictionaries() {
    const dictionaries = listFiles('src/i18n/dictionaries').filter((file) => /\/[a-z]{2}(-[A-Z]{2})?\.js$/.test(file));
    if (dictionaries.length === 0) fail('no dictionary under src/i18n/dictionaries/ — update scripts/eject.js.');

    for (const dictionary of dictionaries) {
        replaceBlock(dictionary, '\n    // <docs>\n', '    // </docs>\n', '');
    }
}

/**
 * Turns every `*.site.jsx` route file into a plain `*.jsx` one.
 *
 * The suffix only tells the site routes apart from the documentation ones (see the
 * SURFACES block of next.config.ts); without the documentation it is just a trap for
 * whoever adds a route. Files are found by walking the folder rather than listed: a
 * route added to the site follows without touching this script.
 */
function renameSiteRoutes() {
    const routes = listFiles('src/app/(site)').filter((file) => file.endsWith('.site.jsx'));
    if (routes.length === 0) fail('no *.site.jsx file under src/app/(site)/ — update scripts/eject.js.');

    for (const route of routes) move(route, route.replace(/\.site\.jsx$/, '.jsx'));

    // Les en-têtes qui EXPLIQUAIENT le suffixe : ils perdent leur paragraphe.
    patch('src/app/(site)/layout.jsx', [
        [
            `// Le groupe (site) n'ajoute AUCUN segment d'URL : il range les routes du site à part de
// celles de la documentation (groupe (docs)). Les deux surfaces ne sont jamais servies
// ensemble : le suffixe \`.site.jsx\` de ce fichier n'en fait un layout que lorsque
// \`SURFACE=site\` (cf. SURFACES dans next.config.ts).
`,
            `// Le groupe (site) n'ajoute AUCUN segment d'URL : il range les routes du site sous un
// même dossier.
`,
        ],
    ]);
    patch('src/app/(site)/[locale]/[[...slug]]/page.jsx', [
        [
            `//
// Le suffixe \`.site.jsx\` fait de ce fichier une route de la seule surface « site » (cf.
// SURFACES dans next.config.ts) : la documentation, servie à part, a la même forme d'URL.
`,
            '',
        ],
    ]);
}

/**
 * Rewrites the comments of the shared app files that described two surfaces.
 */
function rewriteSharedAppComments() {
    patch('src/app/layout.tsx', [
        [
            '// LAYOUT RACINE — coquille commune à toutes les surfaces du dépôt',
            '// LAYOUT RACINE — coquille commune à toutes les pages du site',
        ],
        [
            '// Ce layout ne contient que ce que les surfaces partagent réellement : le document, les',
            '// Ce layout ne contient que ce que les pages partagent réellement : le document, les',
        ],
        [
            '// La langue est le PREMIER segment du chemin, dans les deux surfaces. Seul le sous-chemin',
            '// La langue est le PREMIER segment du chemin. Seul le sous-chemin',
        ],
        [
            "// (la porte d'entrée `/` de chaque surface) garde la langue par défaut.",
            "// (la porte d'entrée `/` du site) garde la langue par défaut.",
        ],
        [
            `//   • le layout de langue (du site comme de la documentation) pose \`lang={locale}\` sur
//     son propre élément racine.`,
            '//   • le layout de langue pose `lang={locale}` sur son propre élément racine.',
        ],
        [
            `// LocaleProvider (site) et DocsLocaleProvider (documentation) prennent ensuite le relais
// pour les navigations CLIENTES, que ce script ne rejoue pas.`,
            `// LocaleProvider prend ensuite le relais pour les navigations CLIENTES, que ce script ne
// rejoue pas.`,
        ],
    ]);
    replaceBlock(
        'src/app/layout.tsx',
        "// polices, les scripts d'amorçage et les providers. Le dépôt template porte deux\n",
        "// un dépôt éjecté, qui n'a plus que le site.\n",
        `// polices, les scripts d'amorçage et les providers. Le site piloté par le manifeste vit
// dans src/app/(site)/, sous /<langue> ; son <Header> et son <Footer> vivent dans le
// layout du segment [locale].
`,
    );

    patch('src/app/not-found.jsx', [
        [
            `// C'est celle-ci qui s'affiche pour toute URL n'appariant aucune route, quelle que soit la
// surface servie (documentation ou site, cf. SURFACES dans next.config.ts) : ce fichier
// garde l'extension nue et sert aux deux. Les routes attrape-tout
`,
            `// C'est celle-ci qui s'affiche pour toute URL n'appariant aucune route. Les routes attrape-tout
`,
        ],
        [
            `// « type de nœud absent de PAGE_TYPES »). Il n'y a délibérément pas d'équivalent pour une
// surface de documentation : sa route n'appelle notFound() que si le module des pages et
// la liste des chemins divergeaient, ce que le générateur unique rend impossible.
`,
            `// « type de nœud absent de PAGE_TYPES »).
`,
        ],
        [
            `// de la surface servie : sa porte d'entrée, qui négocie la langue (documentation comme
// site).
`,
            `// du site : la porte d'entrée qui négocie la langue.
`,
        ],
    ]);

    patch('src/app/globals.scss', [
        [
            `illisible. Posés ici, sur <body>, plutôt que dans un layout : les deux surfaces du dépôt
// (groupes (site) et (docs), servis l'un ou l'autre) ET les écrans sans layout`,
            `illisible. Posés ici, sur <body>, plutôt que dans un layout : le site (groupe (site))
// ET les écrans sans layout`,
        ],
    ]);
}

// Bloc SURFACES de next.config.ts, délimité par deux bandeaux pour être retiré d'un geste.
const SURFACES_START = `// =================================================================
// SURFACES — la documentation OU le site, jamais les deux à la fois
`;
const SURFACES_END = '// ================================================================= fin des SURFACES\n';

/**
 * Strips next.config.ts down to the site: no surface switch, no MDX.
 *
 * A single rule of the SURFACES block survives: the Playwright servers build into
 * their own folder, so they can run next to `npm run dev`.
 */
function stripNextConfig() {
    patch('next.config.ts', [
        ['import createMDX from "@next/mdx";\n', ''],
        [
            `  // Routes, répertoire de sortie et tsconfig de la surface servie (cf. SURFACES).
  ...surfaceConfig,`,
            `  // Dossier de build des serveurs de Playwright (cf. plus haut).
  ...e2eDistDir,`,
        ],
    ]);

    replaceBlock(
        'next.config.ts',
        SURFACES_START,
        SURFACES_END,
        `// Les serveurs de Playwright (\`PLAYWRIGHT=1\`, posé par playwright.config.ts) construisent
// dans leur propre dossier : Next 16 pose un verrou (\`<distDir>/lock\`) qui refuse un
// second \`next dev\` sur le même dossier, et la suite e2e doit pouvoir tourner à côté de
// \`npm run dev\`. Jamais à l'export, où \`distDir\` désignerait la DESTINATION de l'export.
const e2eDistDir =
  process.env.PLAYWRIGHT === "1" && !isStaticExport ? { distDir: ".next-e2e" } : {};
`,
    );

    // MDX : le greffon Next et son seul greffon remark disparaissent avec le contenu.
    replaceBlock(
        'next.config.ts',
        '// Le greffon est donné sous forme SÉRIALISABLE (nom + options) et non par référence de\n',
        'export default withMDX(nextConfig);',
        'export default nextConfig;',
    );
}

/**
 * Reduces the Playwright configuration to the site project and its server.
 */
function stripPlaywrightConfig() {
    patch('playwright.config.ts', [
        ["import { docsRoutes } from './e2e/docs/helpers/routes';\n", ''],
        [
            `const DOCS_PORT = 3100;
const SITE_PORT = 3101;
const DOCS_URL = \`http://localhost:\${DOCS_PORT}\`;
`,
            'const SITE_PORT = 3101;\n',
        ],
        [
            `    {
      name: 'docs',
      testDir: './e2e/docs',
      use: { ...devices['Desktop Chrome'], baseURL: DOCS_URL },
      metadata: { warmup: docsRoutes() },
    },
`,
            '',
        ],
        [
            `  // Chaque commande fait tourner les générateurs dont SA surface a besoin avant \`next dev\`
  // — donc les artefacts générés sont déjà résolus quand le serveur répond : tout le
  // pipeline pour la documentation (\`generate\`), l'index de recherche seul pour le site.
`,
            `  // La commande construit l'index de recherche avant \`next dev\` — donc l'artefact généré
  // est déjà résolu quand le serveur répond.
`,
        ],
        [
            `    {
      command: \`npm run generate && npx next dev --port \${DOCS_PORT}\`,
      url: DOCS_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: { SURFACE: 'docs', PLAYWRIGHT: '1' },
    },
`,
            '',
        ],
        ["      env: { SURFACE: 'site', PLAYWRIGHT: '1' },", "      env: { PLAYWRIGHT: '1' },"],
        // Les tests du globe vivaient dans la suite de la documentation.
        [
            ` globe tournent. e2e/docs/edge-cases.spec.ts isole déjà SES propres tests Globe entre eux
  // (\`test.describe.serial\`) ; ce plafond global les isole aussi des AUTRES fichiers.
`,
            ` globe tournent (suite de la documentation du template).
`,
        ],
        ['    // Le globe (WebGL) est exclu de la comparaison pixel — cf. e2e/docs/edge-cases.spec.ts.\n    //\n', ''],
    ]);

    replaceBlock(
        'playwright.config.ts',
        '// DEUX PROJETS, DEUX SERVEURS.',
        '// ne dépend que de `next`.\n',
        `// UN PROJET, UN SERVEUR, sur un port (3101) distinct de celui du serveur de
// développement (3000) ; \`PLAYWRIGHT=1\` lui donne son propre \`distDir\` (cf.
// next.config.ts) : la suite tourne à côté d'un \`npm run dev\` ouvert, sans conflit de
// verrou.
//
// La commande appelle \`next dev\` directement, avec le port explicite, plutôt que les
// scripts de package.json, qu'un projet adapte à ses besoins : la suite ne dépend que de
// \`next\`.
`,
    );

    patch('e2e/global-setup.ts', [
        [
            '  \'supprimez `.next-e2e/dev/cache` et `.next-e2e-docs/dev/cache` puis relancez la suite\';',
            '  \'supprimez `.next-e2e/dev/cache` puis relancez la suite\';',
        ],
    ]);
}

// =================================================================
// Les opérations — fichiers de configuration
// =================================================================

/**
 * Rewrites package.json: scripts, then the dependencies the removed surface carried.
 *
 * `npm run dev` already serves the site in the template repository, and keeps doing
 * so. `npm run build` becomes a server build (`npm run start`); the static export moves
 * to `build:static`, which takes the command of `build:site`. No script sets the
 * deployment subpath (NEXT_PUBLIC_BASE_PATH): its value was that of the template
 * repository.
 *
 * The MDX dependencies of the `content` PAGE stay (@mdx-js/mdx, remark-frontmatter,
 * remark-gfm): only those of the documentation's MDX module loader go.
 */
function rewritePackageJson() {
    patchJson('package.json', (pkg) => {
        const scripts = pkg.scripts;
        for (const name of ['dev', 'dev:docs', 'build', 'build:site', 'build:docs', 'dev:api', 'eject']) {
            if (!(name in scripts)) throw new Error(`missing script "${name}"`);
        }

        scripts.build = 'npm run build:search && next build';
        scripts.start = 'next start';
        scripts['build:static'] = scripts['build:site'];

        for (const script of [
            'dev:docs',
            'build:site',
            'eject',
            'generate',
            'build:docs',
            'build:inventory',
            'build:registry',
            'check:registry',
            'build:docs-index',
            'build:props',
            'build:tokens',
        ]) {
            delete scripts[script];
        }

        // La barrière perd les contrôles des générateurs de la documentation.
        scripts.verify = [
            'npm run lint',
            'npm run test',
            'npm run check:palette',
            'npm run check:fonts',
            'npm run validate:config',
            'npm run check:gql',
            'npm run check:i18n -- --strict',
        ].join(' && ');

        for (const dep of [
            '@mdx-js/loader',
            '@mdx-js/react',
            '@next/mdx',
            '@fontsource-variable/jetbrains-mono',
        ]) {
            if (!(dep in pkg.dependencies)) throw new Error(`missing dependency "${dep}"`);
            delete pkg.dependencies[dep];
        }
        for (const dep of ['react-docgen', 'acorn', 'acorn-jsx']) {
            if (!(dep in pkg.devDependencies)) throw new Error(`missing dev dependency "${dep}"`);
            delete pkg.devDependencies[dep];
        }

        return pkg;
    });
}

// Bandeau de la section de .env.example consacrée à l'export statique : elle court de là
// jusqu'à la fin du fichier et est réécrite en bloc. Le texte d'origine décrit les scripts
// et le sous-chemin du dépôt template, ce qui n'est vrai nulle part après l'eject.
const ENV_STATIC_EXPORT_BANNER = `# =================================================================
# DOCUMENTATION — export statique vers GitHub Pages
# =================================================================
`;

/**
 * Builds the static-export section of .env.example for the ejected repository.
 *
 * @returns {string} The section, from its banner to the end of the file.
 */
function envStaticExportSection() {
    return `# =================================================================
# EXPORT STATIQUE — hébergement sans serveur Node (GitHub Pages et consorts)
# =================================================================
# Ces variables ne servent qu'à l'export statique : \`npm run build:static\` (le site,
# exporté dans out/). Ni \`npm run dev\` ni \`npm run build\` ne les lisent.
#
# Règle de dérivation : GitHub Pages sert un dépôt de projet sous
# https://<compte>.github.io/<dépôt>/. Le sous-chemin VAUT donc le nom du dépôt.

# STATIC_EXPORT=1
# Active output:'export' + basePath + assetPrefix + images.unoptimized dans
# next.config.ts. Sans elle, aucun de ces réglages n'est appliqué. Posée par les
# scripts d'export : inutile de la renseigner à la main.

# NEXT_PUBLIC_BASE_PATH=/mon-depot
# Sous-chemin de déploiement, sans barre oblique finale. Préfixe NEXT_PUBLIC_ requis :
# la valeur doit être visible côté navigateur pour src/utils/url/withBasePath.js, qui
# l'ajoute aux URL absolues que Next ne réécrit pas lui-même (fetch, textures WebGL,
# url() en style inline). next/link et next/image, eux, la prennent en compte seuls.
`;
}

/**
 * Rewrites the configuration files that describe the machinery the eject removed or renamed.
 *
 * LITERAL, targeted rewrites — no generic substitution, which would let through
 * sentences made false by changing a single word.
 */
function rewriteConfigFiles() {
    patchWith('.env.example', (text, eol) => {
        const start = text.indexOf(ENV_STATIC_EXPORT_BANNER);
        if (start === -1) fail(patternMissing('.env.example', ENV_STATIC_EXPORT_BANNER, eol));

        return text.slice(0, start) + envStaticExportSection();
    });

    patch('eslint.config.mjs', [
        [
            `      // Sorties de l'export statique : out/ est la documentation générée par
      // \`npm run build:docs\`, out-site/ le site généré par \`npm run build:site\`, tmp/ la`,
            `      // Sorties de l'export statique : out/ est le site généré par
      // \`npm run build:static\`, tmp/ la`,
        ],
        ['      ".next-docs/**",\n', ''],
        ['      ".next-e2e-docs/**",\n', ''],
        ['      "out-site/**",\n', ''],
        [
            `      // Module généré par scripts/build-registry.js : sa forme est décidée par
      // le script, pas par le lint. registry/examples/ reste linté, lui — ce
      // sont des composants React distribués, ils doivent tenir la même barre.
      "registry/__registry__.js",
      // Idem pour les deux modules générés par scripts/build-docs-index.js.
      // docs/content/**.mdx n'est pas concerné : ESLint ne lint pas le MDX.
      "docs/__docs__.js",
      "docs/__docs-pages__.js",
`,
            '',
        ],
    ]);
}

/**
 * Rewrites the CI workflows so that they stay true in the ejected repository.
 *
 * Two defects to prevent, both invisible inside the template repository:
 *   • verify.yml holds the `eject` job, which calls a script this operation deletes:
 *     the CI of the ejected repository would fail on the first push;
 *   • it chains individual commands instead of `npm run verify`, and so lets through
 *     what the full gate checks (e.g. `check:i18n --strict`).
 */
function rewriteWorkflows() {
    patch('.github/workflows/verify.yml', [
        [
            `      - name: Lint
        run: npm run lint

      - name: Check palette sync
        run: npm run check:palette

      - name: Validate site config
        run: npm run validate:config

      - name: Check GraphQL documents
        run: npm run check:gql

      # Chaque item du registry installe ce qu'il lit : variables CSS, classes, modules.
      - name: Check registry closure
        run: npm run check:registry

      - name: Unit tests
        run: npm run test

`,
            `      # \`npm run verify\` est la barrière unique du dépôt (cf. package.json) : la CI ne
      # tient pas sa propre liste de commandes, qui divergerait.
      - name: Verify
        run: npm run verify

`,
        ],
        // `npm run build` ne construit plus que le site, en build serveur.
        [
            `      # Les deux surfaces, chacune en export statique : la documentation dans out/, le site
      # dans out-site/. Toutes deux construisent dans .next/, d'où le cache ci-dessus.
`,
            '',
        ],
    ]);

    // Le job `eject` est le DERNIER du fichier, introduit par un bandeau de commentaire :
    // on retire tout depuis ce bandeau. Le contrôle structurel garantit qu'aucun autre job
    // n'a été ajouté après lui — il partirait avec, en silence.
    const EJECT_JOB_BANNER = `  # =================================================================
  # EJECT — le dépôt reste éjectable
`;
    patchWith('.github/workflows/verify.yml', (text, eol) => {
        const start = text.indexOf(EJECT_JOB_BANNER);
        if (start === -1) fail(patternMissing('.github/workflows/verify.yml', EJECT_JOB_BANNER, eol));

        const tail = text.slice(start);
        const jobs = tail.match(/^ {2}[A-Za-z0-9_-]+:[ \t]*$/gm) ?? [];
        if (jobs.length !== 1 || jobs[0].trim() !== 'eject:') {
            fail(
                `.github/workflows/verify.yml: the EJECT banner must introduce a SINGLE job, \`eject\`, ` +
                `last in the file (found: ${jobs.map((job) => job.trim()).join(', ') || 'none'}). ` +
                'Adapt rewriteWorkflows() in scripts/eject.js.',
            );
        }

        return `${text.slice(0, start).trimEnd()}\n`;
    });
}

// Fichiers de prose du dépôt template qui traînent à la racine : notes d'architecture et
// prompts des chantiers, recette. Ils décrivent le travail SUR le template, jamais le
// dashboard du consommateur. Ils sont suivis par git ou seulement présents
// dans la copie locale de l'auteur (ignorés) — d'où un motif plutôt qu'une liste figée.
const TEMPLATE_PROSE =
    /^(RECETTE_\w+|(POST_)?TEMPLATIZATION_\w+|LANGUAGE_SWITCHER_\w+|DOCS_REFONTE_\w+|PROMPTS_\w+)\.md$/;

// Dossier versionné qui accueille ces notes (TEMPLATIZATION_*, LANGUAGE_SWITCHER_*,
// POST_TEMPLATIZATION_*). Son absence n'est pas une erreur : l'auteur du template prévoit de
// le supprimer avant de fusionner dans main, et l'eject doit rester possible après.
const TEMPLATE_PROSE_DIR = 'docs-internal';

/**
 * Removes the template's own prose and changelog.
 *
 * CONTRIBUTING.md is meant for people working on the template itself and points to a
 * git-ignored CLAUDE.md; CHANGELOG.md is the history of the template. Neither belongs
 * to the consumer.
 */
function removeTemplateProse() {
    remove('CONTRIBUTING.md');
    remove('CHANGELOG.md');

    const prose = fs.readdirSync(PROJECT_ROOT).filter((name) => TEMPLATE_PROSE.test(name));
    for (const name of prose.sort()) remove(name);

    remove(TEMPLATE_PROSE_DIR);
}

/**
 * Removes the .gitignore entries whose target no longer exists after the eject.
 *
 * Only entries whose target disappears are removed: the artefacts generated for the
 * registry, the documentation index and the props tables go with their generators, as
 * do the folders of the second surface. Personal entries (CLAUDE.md, .claude/…, TODO…)
 * are unrelated to the template and left as they are.
 */
function cleanGitignore() {
    // Les notes de chantier vivent dans docs-internal/, versionné : plus aucune entrée
    // .gitignore ne les concerne. Garde-fou — une entrée qui les ferait réapparaître comme
    // ignorées les soustrairait à git, donc à la copie de la CI, et l'étape de suppression
    // de docs-internal/ (cf. removeTemplateProse) ne serait plus jamais exercée.
    patchWith('.gitignore', (text) => {
        if (/^\/?docs-internal/m.test(text) || /^(POST_)?TEMPLATIZATION_\w+\.md$/m.test(text)) {
            fail('.gitignore ignores the working notes again: docs-internal/ must stay under version control.');
        }
        return text;
    });

    patch('.gitignore', [
        [
            `# seconde surface (cf. SURFACES dans next.config.ts) : serveur de dev de la
# documentation, serveurs de dev de Playwright, et export statique du site
/.next-docs/
/.next-e2e/
/.next-e2e-docs/
/out-site/`,
            `# serveur de dev de Playwright (cf. next.config.ts)
/.next-e2e/`,
        ],
        [
            `# registry (généré par scripts/build-registry.js, cf. npm run generate)
/public/r/
/registry/__registry__.js

# documentation (généré par scripts/build-docs-index.js, cf. npm run generate)
/docs/__docs__.js
/docs/__docs-pages__.js

# tables de props (généré par scripts/build-props-doc.js, cf. npm run generate)
/docs/__props__.json

`,
            '',
        ],
        ['(cf. npm run build:docs)', '(cf. npm run build:static)'],
    ]);
}

// =================================================================
// Parcours de l'arbre tel qu'il sera
// =================================================================

// Dossiers jamais explorés : dépendances, caches de build, rapports de test et traces
// d'agent (.playwright-mcp), qui contiennent des chemins sans rapport avec le dépôt.
const SCAN_SKIP_DIRS = new Set([
    'node_modules', '.git', '.next', '.next-docs', '.next-e2e', '.next-e2e-docs', 'out', 'out-site',
    'test-results', 'playwright-report', 'coverage', '.claude', '.playwright-mcp',
]);
const SCAN_SKIP_FILES = new Set(['package-lock.json']);
const SCAN_BINARY = /\.(png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|eot|pdf|mp4|webm|zip)$|\.tsbuildinfo$/i;

/**
 * Lists the files that will still exist at the end of the operation, with their content.
 *
 * Reads the tree as it will be, not as it is: in a dry run, files deleted or renamed
 * earlier are skipped or renamed, and rewritten or created contents are read from the
 * virtual state. This makes the `--dry-run` checks identical to those of a real run.
 *
 * @returns {Array<{ file: string, text: string }>} Project-relative path and LF content.
 */
function survivingTextFiles() {
    const files = [];
    const seen = new Set();

    const walk = (directory) => {
        for (const entry of fs.readdirSync(abs(directory), { withFileTypes: true })) {
            const onDisk = directory === '.' ? entry.name : `${directory}/${entry.name}`;
            const relative = afterMoves(onDisk);

            // Ni lien symbolique ni fichier spécial : on ne lit que ce qu'on peut lire.
            if (!entry.isDirectory() && !entry.isFile()) continue;

            if (entry.isDirectory()) {
                if (SCAN_SKIP_DIRS.has(entry.name)) continue;
                if (isUnder(relative, removedPaths)) continue;
                walk(onDisk);
                continue;
            }

            if (isUnder(relative, removedPaths)) continue;
            if (SCAN_SKIP_FILES.has(entry.name) || SCAN_BINARY.test(entry.name)) continue;

            seen.add(relative);
            files.push({ file: relative, text: readText(relative).text });
        }
    };
    walk('.');

    // Fichiers que la simulation vient de créer et qui n'existent pas encore sur disque.
    for (const [relative, { text }] of virtualFiles) {
        if (!seen.has(relative) && !isUnder(relative, removedPaths)) files.push({ file: relative, text });
    }

    return files;
}

// Fichiers du PROJET — ceux que le dépôt versionne et que la CI copie. Les notes locales
// de l'auteur (CLAUDE.md, DESIGN_SYSTEM.md, ignorés par git) ne sont pas de son ressort.
const PROJECT_DIRS = ['src', 'scripts', 'e2e', 'config', '.github', 'public', 'docs'];
const PROJECT_ROOT_FILES = new Set([
    'next.config.ts', 'playwright.config.ts', 'package.json', 'tsconfig.json', 'eslint.config.mjs',
    'vitest.config.mjs', 'vitest.setup.mjs', 'postcss.config.mjs', '.env.example', '.gitignore',
    'README.md',
]);
const isProjectFile = (file) => PROJECT_ROOT_FILES.has(file) || isUnder(file, PROJECT_DIRS);

// Chemin d'une route du site avec son suffixe de surface : `page.site.jsx`,
// `layout.site.jsx`, `not-found.site.jsx`.
const SITE_ROUTE_REFERENCE = /\b(page|layout|not-found)\.site\.jsx\b/g;

/**
 * Points every reference to a renamed route file at its new, suffix-free name.
 *
 * Dozens of comments and docstrings quote the path of a site route
 * ("src/app/(site)/[locale]/layout.site.jsx"). Once the files are renamed the pattern
 * is unambiguous; only the paragraphs that EXPLAIN the suffix would suffer, and they
 * are rewritten before this pass (see renameSiteRoutes).
 */
function retargetSiteRouteReferences() {
    for (const { file, text } of survivingTextFiles()) {
        if (!isProjectFile(file)) continue;
        if (!text.match(SITE_ROUTE_REFERENCE)) continue;

        patchWith(file, (content) => content.replace(SITE_ROUTE_REFERENCE, '$1.jsx'));
    }
}

// Ce qui ne doit plus exister nulle part dans le projet d'un dépôt éjecté : un
// suffixe de surface, ou la variable qui choisissait la surface.
const SURFACE_LEFTOVER = /\.(site|docs)\.jsx\b|process\.env\.SURFACE|\bSURFACE=|cf\. SURFACES/;

/**
 * Fails when a project file still refers to the surface machinery the eject removed.
 *
 * Last safety net: a file still naming `SURFACE` or a surface suffix was added to the
 * template without this script knowing. A CI failure is better than an ejected
 * repository whose comments, or worse its scripts, lie.
 */
function assertNoSurfaceLeftovers() {
    const leftovers = survivingTextFiles()
        .filter(({ file, text }) => isProjectFile(file) && SURFACE_LEFTOVER.test(text))
        .map(({ file }) => file);

    if (leftovers.length > 0) {
        fail(
            `these files still mention the template's surfaces: ${leftovers.join(', ')}. ` +
            'Add their rewrite to scripts/eject.js.',
        );
    }
}

// `assets/` ou `assets\` en tête d'un chemin : précédé du début de ligne ou d'un caractère
// qui ne peut pas faire partie d'un nom (donc pas `public/assets/`… sauf via le `/`, ce qui
// ne fait que rendre le contrôle PLUS prudent : un faux positif conserve le dossier).
const ASSETS_REFERENCE = /(^|[^\w.-])assets[\\/]/;

/**
 * Removes the root `assets/` folder, after checking that nothing refers to it.
 *
 * This icon folder appears in no import, alias or configuration of the repository.
 * Deleting it is still NOT assumed safe: the check reads every text file that will
 * survive the eject and keeps the folder, with a warning, if one refers to it. Must run
 * LAST, after the other deletions and rewrites, otherwise it would see files that are
 * about to disappear (this script itself, the template prose…).
 */
function removeAssetsIfUnreferenced() {
    if (!exists('assets')) return;

    const referrers = survivingTextFiles()
        .filter(({ file, text }) => !isUnder(file, ['assets']) && ASSETS_REFERENCE.test(text))
        .map(({ file }) => file);

    if (referrers.length === 0) {
        remove('assets');
        return;
    }

    warnings.push(
        `assets/ is kept: it is referenced by ${referrers.slice(0, 5).join(', ')}` +
        `${referrers.length > 5 ? `… (+${referrers.length - 5})` : ''}. Delete it by hand if you do not need it.`,
    );
    log('kept', `assets/ (referenced by ${referrers.length} file${referrers.length > 1 ? 's' : ''})`);
}

/**
 * Replaces the template's README with a starter one and removes the script itself.
 */
function finalise() {
    write('README.md', starterReadme());
    remove('scripts/eject.js');

    // Ce test lit les constantes exportées par le script : il ne survit pas à sa suppression.
    remove('src/page-templates/components/HomePage/homeLinks.eject.test.js');
}

// =================================================================
// Point d'entrée
// =================================================================

/**
 * Runs every operation of the eject, in order.
 *
 * Called twice for a real run (dry first, then for good) and once for `--dry-run`.
 * Order matters: retargeting the references to renamed routes follows the deletions
 * (it only reads what survives), and the check for `assets/` references comes last
 * (see removeAssetsIfUnreferenced).
 */
function runOperations() {
    resetManifest();
    removeDemoBaselines();

    removeDocsSurface();
    removeDocsDictionaries();
    renameSiteRoutes();
    rewriteSharedAppComments();
    stripNextConfig();
    stripPlaywrightConfig();

    removeTemplateProse();
    cleanGitignore();
    rewritePackageJson();
    rewriteWorkflows();
    rewriteConfigFiles();
    finalise();

    retargetSiteRouteReferences();
    assertNoSurfaceLeftovers();

    removeAssetsIfUnreferenced();
}

/**
 * Forgets everything the dry pass recorded, before the real pass starts from scratch.
 */
function resetState() {
    performed.length = 0;
    virtualMoves.clear();
    virtualFiles.clear();
    virtualRemoved.length = 0;
    removedPaths.length = 0;
    warnings.length = 0;
}

function main() {
    if (options.help) {
        console.log(HELP);
        return;
    }

    assertKnownOptions();
    assertNotEjected();
    assertCleanTree();

    // Fin de ligne des fichiers que le script CRÉE : celle du dépôt, lue sur package.json.
    projectEol = detectEol(fs.readFileSync(abs('package.json'), 'utf8'));

    // CONTRÔLE PRÉALABLE : toute la suite d'opérations est déroulée à blanc, motifs compris,
    // AVANT la première écriture. Un motif périmé (ou un fichier manquant) arrête le script
    // ici, l'arbre intact.
    if (!options.dryRun) {
        simulating = true;
        quiet = true;
        runOperations();
        const checked = performed.length;
        resetState();
        simulating = false;
        quiet = false;
        console.log(`\nPre-flight check: ${checked} operations dry-run, tree untouched.`);
    }

    console.log(`\neject${options.dryRun ? ' (dry run)' : ''}`);
    console.log('  The whole documentation surface is removed: the repository only serves the site.');
    console.log('  The demo manifest is replaced with a minimal one.');
    console.log('  This operation is IRREVERSIBLE (apart from `git checkout .`).');

    confirm();
    console.log('');

    try {
        runOperations();
    } catch (error) {
        // Les motifs ont tous été vérifiés : ce qui échoue ici est le système de fichiers
        // (droits, fichier verrouillé par un éditeur ou un antivirus sous Windows).
        console.error(`\neject: system error during execution — ${error.message}`);
        console.error(
            'The tree is half ejected. Roll back with `git checkout . && git clean -fd`, ' +
            'then run again (close the programs that have the repository open).\n',
        );
        process.exit(1);
    }

    console.log(`\n${performed.length} operations${options.dryRun ? ' simulated' : ''}.`);

    for (const warning of warnings) console.warn(`\nWarning: ${warning}`);

    if (options.dryRun) {
        console.log('\nDry run: nothing was written.\n');
        return;
    }

    console.log(`
Done. Your next three steps:

  1. npm install                      (the removed dependencies leave the lock file)
  2. edit config/site.config.json     (the demo tree is kept as
                                       config/site.config.example.json)
  3. cp .env.example .env.local       and set NEXT_PUBLIC_API_URL

Then "npm run dev": your site is served at http://localhost:3000.
Your text pages (methodology, sources…) are "content" nodes of the manifest:
config/content/pages/a-propos.fr.md shows how to write one.
Review "git diff" before committing.
`);
}

if (require.main === module) {
    main();
}

module.exports = { MINIMAL_SITE_CONFIG, MINIMAL_HOME_CONTENT, MINIMAL_CONTENT_PAGES };
