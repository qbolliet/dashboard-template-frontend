#!/usr/bin/env node

// =================================================================
// EJECT — repartir d'un site vierge, avec ou sans la documentation
// =================================================================
// Le dépôt template porte deux surfaces servies l'une OU l'autre par Next, selon la
// variable `SURFACE` (cf. le bloc SURFACES de next.config.ts) : la documentation du
// template (src/app/(docs)/, fichiers `*.docs.jsx`, `npm run dev`) et le site piloté par
// le manifeste (src/app/(site)/, fichiers `*.site.jsx`, `npm run dev:site`). Les deux
// sont déjà à la racine : rien n'est à déplacer. Ce qu'un consommateur du template doit
// faire en partant, c'est retirer ce qui documente le TEMPLATE et repartir d'un site
// vierge — un manifeste minimal (accueil + « À propos ») à la place de l'arbre de
// démonstration. C'est l'objet de ce script, exécuté une fois, qui laisse un diff git
// relisible.
//
// DEUX MODES : décrits une seule fois, dans HELP ci-dessous (`--help`), et détaillés par
// dossier dans docs/content/guides/partir-du-template.mdx.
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
    keepDocs: argv.includes('--keep-docs'),
    yes: argv.includes('--yes') || argv.includes('-y'),
    force: argv.includes('--force'),
    dryRun: argv.includes('--dry-run'),
    help: argv.includes('--help') || argv.includes('-h'),
};

const HELP = `
Usage : node scripts/eject.js [options]

Repart d'un site vierge : l'arbre de démonstration de config/site.config.json est
remplacé par un manifeste minimal (accueil + « À propos ») et conservé en
config/site.config.example.json. Sans option, la documentation du template est
retirée : le dépôt ne sert plus que le site, à la racine (\`npm run dev\`, port 3000).
Opération unique et irréversible — le script se supprime lui-même à la fin. Il retire
aussi ce qui ne concerne que le template : CHANGELOG et CONTRIBUTING, notes de chantier
(docs-internal/, RECETTE_*, PROMPTS_*, DOCS_REFONTE_*…), dossier assets/ s'il n'est
référencé nulle part, et le job \`eject\` de la CI.

Options
  --keep-docs   Conserve la machinerie de documentation (MDX, playgrounds, tables de
                props, registry) pour documenter votre propre dashboard. Les deux
                surfaces restent déployables à part : le site sur \`npm run dev\` (port
                3000), la documentation sur \`npm run dev:docs\` (port 3001), et
                docs/content/ est réduit à un squelette.
  --dry-run     Déroule l'opération complète sans rien écrire : tous les motifs de
                remplacement sont vérifiés et chaque suppression est listée. C'est la
                forme utilisée en CI pour détecter qu'un renommage a désynchronisé ce
                script. (Une exécution réelle commence toujours par cette passe à blanc.)
  -y, --yes     N'attend pas de confirmation.
  --force       N'exige pas un arbre git propre.
  -h, --help    Affiche cette aide.

Ce qui est conservé ou retiré, dossier par dossier, et la procédure complète : guide
« Partir du template » (docs/content/guides/partir-du-template.mdx).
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
    console.error(`\neject : ${message}\n`);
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
 * Tout le script raisonne en LF : les motifs sont écrits avec des `\n`, et un clone
 * Windows (`core.autocrlf=true`) pose des `\r\n` dans les fichiers. On normalise donc à la
 * lecture et on RESTITUE la fin de ligne d'origine à l'écriture (cf. writeText) — le diff
 * git ne contient ainsi que les lignes réellement modifiées. Un fichier à fins de ligne
 * mélangées est ramené à son EOL majoritaire.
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
    if (!exists(from)) fail(`${from} est introuvable — le dépôt a-t-il déjà été éjecté ?`);
    log('renommé', `${from} → ${to}`);

    if (simulating) {
        virtualMoves.set(to, from);
        return;
    }

    fs.mkdirSync(path.dirname(abs(to)), { recursive: true });
    fs.renameSync(abs(from), abs(to));
}

/**
 * Deletes a file or directory, recursively. Silent when already absent — les artefacts
 * générés (public/r/, docs/__docs__.js…) ne sont pas là sur un dépôt jamais lancé.
 *
 * @param {string} target - Project-relative path.
 */
function remove(target) {
    if (!exists(target)) return;
    log('supprimé', target);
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
    if (!exists(target)) fail(`${target} est introuvable — mettez scripts/eject.js à jour.`);
    remove(target);
}

/**
 * Writes a new file (or replaces one), creating its parent directory as needed.
 *
 * @param {string} target - Project-relative path.
 * @param {string} content - Full file content, in LF — le script le convertit à l'EOL du dépôt.
 */
function write(target, content) {
    log('écrit', target);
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
            ? `\nCe fichier est en CRLF (fins de ligne Windows) : le script les normalise en LF ` +
              `avant de comparer, ce n'est donc PAS la cause — le contenu a réellement changé.\n`
            : '';

    return (
        `motif introuvable dans ${target} :\n\n${search}\n${crlf}\n` +
        'Le fichier a changé depuis la dernière mise à jour de scripts/eject.js. ' +
        'Corrigez le script plutôt que de contourner ce message.'
    );
}

/**
 * Applies ordered literal replacements to a file.
 *
 * Chaque remplacement est VÉRIFIÉ : si la chaîne recherchée est absente, le script
 * s'arrête. C'est la garantie qu'un renommage en amont ne laisse pas passer un eject
 * silencieusement incomplet. La comparaison se fait en LF quelle que soit la fin de ligne
 * du fichier, qui est restituée à l'écriture.
 *
 * @param {string} target - Project-relative path.
 * @param {Array<[string, string]>} replacements - Pairs of exact search and replacement.
 */
function patch(target, replacements) {
    if (!exists(target)) fail(`${target} est introuvable.`);

    const { text, eol } = readText(target);
    let content = text;

    for (const [search, replacement] of replacements) {
        if (!content.includes(search)) fail(patternMissing(target, search, eol));
        content = content.split(search).join(replacement);
    }

    log('modifié', target);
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
    if (!exists(target)) fail(`${target} est introuvable.`);

    const { text, eol } = readText(target);

    log('modifié', target);
    writeText(target, transform(text, eol), eol);
}

/**
 * Replaces a whole block of a file, from a start marker to an end marker, both included.
 *
 * Pour les blocs trop longs pour être recopiés en motif : seules leurs bornes sont
 * vérifiées. Elles sont choisies sur des bandeaux de commentaire, qui ne changent pas au
 * gré des retouches du texte qu'ils encadrent.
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
    if (!exists(target)) fail(`${target} est introuvable.`);

    const { text, eol } = readText(target);

    let next;
    try {
        next = transform(JSON.parse(text));
    } catch (error) {
        fail(`${target} n'a pas la structure attendue : ${error.message}`);
    }

    log('modifié', target);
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
        console.warn('\neject : pas de dépôt git détecté — aucun retour arrière possible.\n');
        return;
    }

    if (status.trim() !== '') {
        fail(
            'l\'arbre de travail n\'est pas propre. Committez ou remisez vos changements ' +
            'd\'abord : le diff git est le SEUL moyen d\'annuler un eject.\n' +
            'Passez --force pour ignorer cet avertissement.',
        );
    }
}

// Signature du dépôt template : la surface par défaut est la documentation. Les deux modes
// la font disparaître — le bloc SURFACES est retiré sans option, et son défaut passe à
// « site » avec --keep-docs.
const TEMPLATE_SURFACE_DEFAULT = 'const SURFACE = process.env.SURFACE ?? "docs";';

/**
 * Refuses to run twice.
 */
function assertNotEjected() {
    const config = fs.readFileSync(abs('next.config.ts'), 'utf8');

    if (!config.includes(TEMPLATE_SURFACE_DEFAULT)) {
        fail(
            'next.config.ts ne sert pas la documentation par défaut ' +
            `(\`${TEMPLATE_SURFACE_DEFAULT}\` absent) : ce dépôt a déjà été éjecté.`,
        );
    }
}

/**
 * Asks for confirmation, unless --yes.
 */
function confirm() {
    if (options.yes || options.dryRun) return;

    process.stdout.write('\nContinuer ? [o/N] ');

    let answer = '';
    try {
        const buffer = Buffer.alloc(8);
        const read = fs.readSync(0, buffer, 0, 8, null);
        answer = buffer.toString('utf8', 0, read).trim().toLowerCase();
    } catch {
        fail('impossible de lire la confirmation — relancez avec --yes.');
    }

    if (answer !== 'o' && answer !== 'oui' && answer !== 'y' && answer !== 'yes') {
        console.log('\nAnnulé, rien n\'a été modifié.\n');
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
                type: 'about',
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

// docs/content/ en mode --keep-docs : deux pages, dont une qui montre les composants
// injectés par src/mdx-components.jsx. Les pages du template sont retirées — elles
// documentent le TEMPLATE, pas le dashboard du consommateur ; elles restent lisibles sur
// le site de documentation en ligne et dans l'historique git du dépôt amont.
const DOCS_SKELETON = {
    'docs/content/index.mdx': `---
title: Documentation
description: Point d'entrée de la documentation de ce projet.
order: 1
---

# Documentation

Cette page est l'accueil de votre documentation, servie par \`npm run dev:docs\` sur
\`http://localhost:3001\`. Le contenu vit dans \`docs/content/**/*.mdx\` et l'index est
reconstruit au lancement (\`scripts/build-docs-index.js\`) — **ajouter une page demande
un redémarrage du serveur de développement**, l'index n'est pas en mode surveillance.

## Frontmatter

Chaque page déclare son titre, sa description et son rang dans la section :

\`\`\`yaml
---
title: Ma page
description: Une phrase qui résume la page.
order: 2
---
\`\`\`

Un dossier devient une section dès qu'il contient un \`index.mdx\` ; les autres
fichiers du dossier en deviennent les entrées, triées par \`order\`.

## Sommaire et ancres

Les titres \`##\` et \`###\` alimentent le sommaire de droite. Leurs identifiants
viennent de \`src/utils/format/slugify.js\`, partagé entre le script d'indexation et
\`src/mdx-components.jsx\` : c'est ce contrat unique qui garantit que les ancres du
sommaire existent réellement dans la page.

## Déploiement

\`npm run build:docs\` exporte la documentation dans \`out/\`, à part du site.
Renseignez \`NEXT_PUBLIC_BASE_PATH\` si elle est servie depuis un sous-chemin (cf.
\`.env.example\`) ; le workflow \`.github/workflows/docs.yml\` le déduit du nom du dépôt
pour GitHub Pages.
`,
    'docs/content/exemple.mdx': `---
title: Exemple
description: Les composants disponibles dans une page MDX, sans import.
order: 2
---

# Exemple

\`src/mdx-components.jsx\` injecte ces composants dans **toutes** les pages MDX : ils
s'utilisent sans \`import\`.

## Rendu d'un exemple

\`<ComponentPreview>\` rend un fichier de \`registry/examples/\` et en affiche la source.
Le nom passé est celui du fichier, sans extension :

\`\`\`mdx
<ComponentPreview name="stat-card-basic" />
\`\`\`

<ComponentPreview name="stat-card-basic" />

## Table des props

\`<PropsTable>\` lit \`docs/__props__.json\`, généré par \`scripts/build-props-doc.js\`
depuis les docstrings des composants :

\`\`\`mdx
<PropsTable component="StatCard" />
\`\`\`

## Playground

\`<ComponentPlayground>\` monte un module de \`docs/playgrounds/\` avec ses contrôles.
Ajouter un playground = un fichier dans \`docs/playgrounds/\` + une entrée dans
\`docs/playgrounds/index.js\`, dont la carte d'import doit rester littérale.
`,
};

/**
 * Builds the README left in the consumer's repository.
 *
 * @param {boolean} keepDocs - Whether the documentation machinery was kept.
 * @returns {string} The full README content.
 */
function starterReadme(keepDocs) {
    const docsLine = keepDocs
        ? `
La documentation de ce projet est une seconde surface, servie et déployée à part :
\`npm run dev:docs\` sur <http://localhost:3001>, \`npm run build:docs\` pour l'exporter.
`
        : '';

    const docsCommands = keepDocs
        ? `- \`npm run dev:docs\` — serveur de développement de la documentation (port 3001)
- \`npm run build:docs\` — export statique de la documentation, dans \`out/\`
`
        : '';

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
${docsLine}
## Les trois premiers gestes

1. **Décrire vos pages** — \`config/site.config.json\` est le manifeste unique : titre,
   langues, et arbre de navigation. Chaque nœud porte un \`path\` *relatif à son parent*,
   un \`name\`, un \`type\` (\`home\`, \`indicator\`, \`indicator_group\`, \`about\`) et
   d'éventuels \`children\`. Ajouter une page, c'est ajouter un nœud — aucun composant à
   écrire. L'arbre de démonstration du template est conservé en
   \`config/site.config.example.json\` comme exemple travaillé.
   Vérifiez le fichier avec \`npm run validate:config\`.

2. **Brancher vos données** — copiez \`.env.example\` en \`.env.local\` et renseignez
   \`NEXT_PUBLIC_API_URL\`. Sans cette variable, l'application tourne sur les fixtures
   en mémoire de \`src/lib/api/fixtures/\` : c'est un mode de fonctionnement à part
   entière, pas un repli d'erreur.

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
${docsCommands}- \`npm run lint\` / \`npm run test\` / \`npm run test:e2e\`
- \`npm run verify\` — la barrière complète, à brancher en CI

## Structure

\`\`\`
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
// Les opérations — communes aux deux modes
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
}

/**
 * Removes the site's visual-regression suite, whose baselines picture the demo manifest.
 *
 * Les instantanés du header montrent l'arbre de DÉMONSTRATION : contre le manifeste
 * minimal, ils échoueraient au premier run, sans rien dire d'une régression. La spec part
 * avec eux plutôt que de laisser un test rouge par construction — un consommateur la
 * rebâtira sur SON chrome (`npm run test:e2e:update`).
 */
function removeDemoBaselines() {
    removeExisting('e2e/site/visual.spec.ts');
    remove('e2e/site/visual.spec.ts-snapshots');
}

// =================================================================
// Les opérations — sans option : le site seul
// =================================================================

/**
 * Deletes the whole documentation surface.
 */
function removeDocsSurface() {
    // Routes, interface et feuille de style de la documentation.
    removeExisting('src/app/(docs)');
    removeExisting('src/features/docs');
    removeExisting('src/mdx-components.jsx');
    remove('src/styles/pages/_api-table.scss');

    // Contenu, registry et artefacts générés.
    removeExisting('docs');
    removeExisting('registry');
    remove('public/r');
    remove('public/tokens.json');

    // Générateurs devenus sans objet.
    remove('scripts/build-docs-index.js');
    remove('scripts/build-props-doc.js');
    remove('scripts/build-tokens-doc.js');
    remove('scripts/build-registry.js');
    remove('scripts/build-inventory.js');
    remove('scripts/lib');

    // Jeux de démonstration qui n'alimentaient que les playgrounds et les exemples.
    remove('src/features/chart/sources/demoData.js');
    remove('src/features/globe/sources/demoData.js');

    // Déploiement de la documentation du template. La prose propre au template
    // (CHANGELOG, CONTRIBUTING…) est traitée à part, car elle part dans les DEUX modes.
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
 * Turns every `*.site.jsx` route file into a plain `*.jsx` one.
 *
 * Le suffixe ne servait qu'à distinguer les routes du site de celles de la documentation
 * (cf. le bloc SURFACES de next.config.ts) ; la documentation partie, il n'est plus qu'un
 * piège pour qui ajoute une route. Les fichiers sont trouvés en parcourant le dossier, pas
 * listés : une route ajoutée au site suit sans retoucher ce script.
 */
function renameSiteRoutes() {
    const routes = listFiles('src/app/(site)').filter((file) => file.endsWith('.site.jsx'));
    if (routes.length === 0) fail('aucun fichier *.site.jsx sous src/app/(site)/ — mettez scripts/eject.js à jour.');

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
            `// (l'accueil de la documentation, la porte d'entrée \`/\` du site) garde la langue par
// défaut.`,
            "// (la porte d'entrée `/` du site) garde la langue par défaut.",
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
            `// de la surface servie : l'accueil de la documentation, ou la porte d'entrée du site
// qui négocie la langue.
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
 * De tout le bloc SURFACES, une seule règle survit : les serveurs de Playwright
 * construisent dans leur propre dossier, pour tourner à côté de `npm run dev`.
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
        '// documentation dans le dépôt template, le site après `npm run eject --keep-docs`.\n',
        `// UN PROJET, UN SERVEUR, sur un port (3101) distinct de celui du serveur de
// développement (3000) ; \`PLAYWRIGHT=1\` lui donne son propre \`distDir\` (cf.
// next.config.ts) : la suite tourne à côté d'un \`npm run dev\` ouvert, sans conflit de
// verrou.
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
// Les opérations — --keep-docs : deux surfaces, le site par défaut
// =================================================================

// Ce qui reste de e2e/docs/ : la fumée et le débordement horizontal, qui dérivent leurs
// routes de docs/content/ et restent donc vrais sur le squelette. Les autres specs
// visaient des pages, des playgrounds et des instantanés du TEMPLATE.
const KEPT_DOCS_E2E = ['e2e/docs/smoke.spec.ts', 'e2e/docs/responsive.spec.ts', 'e2e/docs/helpers/routes.ts'];

/**
 * Makes the site the default surface, and reduces the documentation to a skeleton.
 */
function keepDocsSurface() {
    patch('next.config.ts', [
        [TEMPLATE_SURFACE_DEFAULT, 'const SURFACE = process.env.SURFACE ?? "site";'],
        [
            "// Le dépôt template porte deux surfaces qui ont la même forme d'URL",
            "// Ce dépôt porte deux surfaces qui ont la même forme d'URL",
        ],
    ]);

    // Le contenu : les pages du template partent, un squelette prend leur place.
    removeExisting('docs/content');
    for (const [target, content] of Object.entries(DOCS_SKELETON)) write(target, content);

    for (const kept of KEPT_DOCS_E2E) {
        if (!exists(kept)) fail(`${kept} est introuvable — mettez KEPT_DOCS_E2E à jour.`);
    }
    // Un dossier sans fichier conservé part d'un bloc (instantanés) ; un dossier qui en
    // contient un est vidé du reste (helpers/).
    for (const entry of fs.readdirSync(abs('e2e/docs'), { withFileTypes: true })) {
        const relative = `e2e/docs/${entry.name}`;
        const holdsKept = KEPT_DOCS_E2E.some((kept) => isUnder(kept, [relative]));

        if (!holdsKept) {
            remove(relative);
        } else if (entry.isDirectory()) {
            for (const file of listFiles(relative)) if (!KEPT_DOCS_E2E.includes(file)) remove(file);
        }
    }
}

// =================================================================
// Les opérations — fichiers de configuration, communs aux deux modes
// =================================================================

/**
 * Rewrites package.json: scripts, then the dependencies the removed surface carried.
 *
 * Dans les deux modes, `npm run dev` sert le SITE sur le port 3000 et `npm run build`
 * en fait un build serveur (`npm run start`) ; l'export statique passe sur
 * `build:static`. Le sous-chemin de déploiement (NEXT_PUBLIC_BASE_PATH) et l'URL du
 * registry ne sont plus posés par les scripts : ils valaient ceux du dépôt template.
 *
 * @param {boolean} keepDocs - Whether the documentation machinery was kept.
 */
function rewritePackageJson(keepDocs) {
    patchJson('package.json', (pkg) => {
        const scripts = pkg.scripts;
        for (const name of ['dev', 'dev:site', 'build', 'build:site', 'build:docs', 'dev:api', 'eject']) {
            if (!(name in scripts)) throw new Error(`script « ${name} » absent`);
        }

        const site = keepDocs ? 'cross-env SURFACE=site ' : '';
        scripts.dev = `npm run build:search && ${site}next dev`;
        scripts.build = `npm run build:search && ${site}next build`;
        scripts.start = 'next start';
        scripts['build:static'] = `npm run build:search && cross-env ${keepDocs ? 'SURFACE=site ' : ''}STATIC_EXPORT=1 next build`;
        scripts['dev:api'] = `npm run build:search && cross-env ${keepDocs ? 'SURFACE=site ' : ''}NEXT_PUBLIC_API_URL=http://localhost:4000/graphql next dev`;

        delete scripts['dev:site'];
        delete scripts['build:site'];
        delete scripts.eject;

        if (keepDocs) {
            scripts['dev:docs'] = 'npm run generate && cross-env SURFACE=docs next dev --port 3001';
            scripts['build:docs'] = 'npm run generate && cross-env SURFACE=docs STATIC_EXPORT=1 next build';
        } else {
            for (const script of [
                'generate',
                'build:docs',
                'build:inventory',
                'build:registry',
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
                'remark-frontmatter',
                '@fontsource-variable/jetbrains-mono',
            ]) {
                delete pkg.dependencies[dep];
            }
            for (const dep of ['react-docgen', 'acorn', 'acorn-jsx']) {
                delete pkg.devDependencies[dep];
            }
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
 * @param {boolean} keepDocs - Whether the documentation machinery (and its registry) was kept.
 * @returns {string} The section, from its banner to the end of the file.
 */
function envStaticExportSection(keepDocs) {
    const scripts = keepDocs
        ? `\`npm run build:static\` (le site, exporté dans out-site/) et
# \`npm run build:docs\` (la documentation et son registry, exportés dans out/)`
        : `\`npm run build:static\` (le site, exporté dans out/)`;

    const derivation = keepDocs
        ? `Le sous-chemin VAUT donc le nom du dépôt, et
# l'URL du registry vaut l'URL complète des Pages : .github/workflows/docs.yml les en
# déduit pour la documentation.`
        : 'Le sous-chemin VAUT donc le nom du dépôt.';

    const registry = keepDocs
        ? `
# REGISTRY_BASE_URL=https://<compte>.github.io/<dépôt>
# URL publique du registry, gravée dans les \`registryDependencies\` de public/r/*.json
# par scripts/build-registry.js (\`npm run build:docs\`). Une valeur fausse produit un
# registry qui s'installe sans erreur mais télécharge ses dépendances depuis localhost.
`
        : '';

    return `# =================================================================
# EXPORT STATIQUE — hébergement sans serveur Node (GitHub Pages et consorts)
# =================================================================
# Ces variables ne servent qu'aux exports statiques : ${scripts}. Ni \`npm run dev\` ni
# \`npm run build\` ne les lisent.
#
# Règle de dérivation : GitHub Pages sert un dépôt de projet sous
# https://<compte>.github.io/<dépôt>/. ${derivation}

# STATIC_EXPORT=1
# Active output:'export' + basePath + assetPrefix + images.unoptimized dans
# next.config.ts. Sans elle, aucun de ces réglages n'est appliqué. Posée par les
# scripts d'export : inutile de la renseigner à la main.

# NEXT_PUBLIC_BASE_PATH=/mon-depot
# Sous-chemin de déploiement, sans barre oblique finale. Préfixe NEXT_PUBLIC_ requis :
# la valeur doit être visible côté navigateur pour src/utils/url/withBasePath.js, qui
# l'ajoute aux URL absolues que Next ne réécrit pas lui-même (fetch, textures WebGL,
# url() en style inline). next/link et next/image, eux, la prennent en compte seuls.
${registry}`;
}

/**
 * Rewrites the configuration files that describe the machinery the eject removed or renamed.
 *
 * Réécritures LITTÉRALES et ciblées — pas de substitution générique, qui laisserait passer
 * des phrases devenues fausses en ne changeant qu'un mot.
 *
 * @param {boolean} keepDocs - Whether the documentation machinery was kept.
 */
function rewriteConfigFiles(keepDocs) {
    patchWith('.env.example', (text, eol) => {
        const start = text.indexOf(ENV_STATIC_EXPORT_BANNER);
        if (start === -1) fail(patternMissing('.env.example', ENV_STATIC_EXPORT_BANNER, eol));

        return text.slice(0, start) + envStaticExportSection(keepDocs);
    });

    const outputs = `      // Sorties de l'export statique : out/ est la documentation générée par
      // \`npm run build:docs\`, out-site/ le site généré par \`npm run build:site\`, tmp/ la`;

    if (keepDocs) {
        patch('eslint.config.mjs', [
            [
                outputs,
                `      // Sorties de l'export statique : out/ est la documentation générée par
      // \`npm run build:docs\`, out-site/ le site généré par \`npm run build:static\`, tmp/ la`,
            ],
        ]);
        return;
    }

    patch('eslint.config.mjs', [
        [
            outputs,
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
 * Deux défauts, tous deux invisibles tant qu'on reste dans le dépôt template :
 *   • verify.yml garde le job `eject`, qui appelle un script que cette opération supprime :
 *     la CI du dépôt éjecté échouerait au premier push ;
 *   • il enchaîne des commandes isolées au lieu de `npm run verify`, et laisse donc passer
 *     tout ce que la barrière complète vérifie (ex. `check:i18n --strict`).
 *
 * @param {boolean} keepDocs - Whether the documentation machinery was kept.
 */
function rewriteWorkflows(keepDocs) {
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
                `.github/workflows/verify.yml : le bandeau EJECT doit introduire UN SEUL job, \`eject\`, ` +
                `dernier du fichier (trouvé : ${jobs.map((job) => job.trim()).join(', ') || 'aucun'}). ` +
                'Adaptez rewriteWorkflows() dans scripts/eject.js.',
            );
        }

        return `${text.slice(0, start).trimEnd()}\n`;
    });

    // Le déploiement de la doc survit en --keep-docs, mais `build:docs` ne pose plus le
    // sous-chemin ni l'URL du registry du dépôt template : le workflow les déduit du dépôt
    // qui le fait tourner, ce qui est la règle de GitHub Pages pour un dépôt de projet.
    if (keepDocs) {
        patch('.github/workflows/docs.yml', [
            [
                `      - name: Build docs site and registry
        run: npm run build:docs`,
                `      # GitHub Pages sert un dépôt de projet sous https://<compte>.github.io/<dépôt>/ :
      # le sous-chemin et l'URL du registry en dérivent (cf. .env.example).
      - name: Build docs site and registry
        env:
          NEXT_PUBLIC_BASE_PATH: /\${{ github.event.repository.name }}
          REGISTRY_BASE_URL: https://\${{ github.repository_owner }}.github.io/\${{ github.event.repository.name }}
        run: npm run build:docs`,
            ],
        ]);
    }
}

// Fichiers de prose du dépôt template qui traînent à la racine : notes d'architecture et
// prompts des chantiers, recette. Ils décrivent le travail SUR le template, jamais le
// dashboard du consommateur. Selon l'époque ils sont suivis par git ou seulement présents
// dans la copie locale de l'auteur (ignorés) — d'où un motif plutôt qu'une liste figée.
const TEMPLATE_PROSE =
    /^(RECETTE_\w+|(POST_)?TEMPLATIZATION_\w+|LANGUAGE_SWITCHER_\w+|DOCS_REFONTE_\w+|PROMPTS_\w+)\.md$/;

// Dossier versionné qui accueille désormais ces notes (TEMPLATIZATION_*, LANGUAGE_SWITCHER_*,
// POST_TEMPLATIZATION_*). Son absence n'est pas une erreur : l'auteur du template prévoit de
// le supprimer avant de fusionner dans main, et l'eject doit rester possible après.
const TEMPLATE_PROSE_DIR = 'docs-internal';

/**
 * Removes the template's own prose and changelog, in both modes.
 *
 * CONTRIBUTING.md se présente comme « pour qui travaille sur le template lui-même » et
 * renvoie à un CLAUDE.md ignoré par git ; CHANGELOG.md raconte l'histoire du template. Ni
 * l'un ni l'autre n'est celui du consommateur. En mode --keep-docs, un CHANGELOG d'une
 * ligne prend la place du premier : le dépôt éjecté repart d'un journal vide.
 *
 * @param {boolean} keepDocs - Whether the documentation machinery was kept.
 */
function removeTemplateProse(keepDocs) {
    remove('CONTRIBUTING.md');

    if (keepDocs) {
        write('CHANGELOG.md', '# Changelog — tenez ici le journal des changements notables de votre projet.\n');
    } else {
        remove('CHANGELOG.md');
    }

    const prose = fs.readdirSync(PROJECT_ROOT).filter((name) => TEMPLATE_PROSE.test(name));
    for (const name of prose.sort()) remove(name);

    remove(TEMPLATE_PROSE_DIR);
}

/**
 * Removes the .gitignore entries whose target no longer exists after the eject.
 *
 * Seules les entrées dont l'objet disparaît sont retirées : les artefacts générés par le
 * registry, l'index de documentation et les tables de props partent avec leurs
 * générateurs sans option, mais restent indispensables en --keep-docs, comme les dossiers
 * de la seconde surface. Les entrées d'ordre personnel (CLAUDE.md, .claude/…, TODO…) ne
 * concernent pas le template et sont laissées telles quelles.
 *
 * @param {boolean} keepDocs - Whether the documentation machinery was kept.
 */
function cleanGitignore(keepDocs) {
    // Les notes de chantier vivent dans docs-internal/, versionné : plus aucune entrée
    // .gitignore ne les concerne. Garde-fou — une entrée qui les ferait réapparaître comme
    // ignorées les soustrairait à git, donc à la copie de la CI, et l'étape de suppression
    // de docs-internal/ (cf. removeTemplateProse) ne serait plus jamais exercée.
    patchWith('.gitignore', (text) => {
        if (/^\/?docs-internal/m.test(text) || /^(POST_)?TEMPLATIZATION_\w+\.md$/m.test(text)) {
            fail('.gitignore ignore à nouveau les notes de chantier : docs-internal/ doit rester versionné.');
        }
        return text;
    });

    if (keepDocs) return;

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
            `# registry (généré par scripts/build-registry.js, cf. scripts dev / prebuild)
/public/r/
/registry/__registry__.js

# documentation (généré par scripts/build-docs-index.js, cf. scripts dev / prebuild)
/docs/__docs__.js
/docs/__docs-pages__.js

# tables de props (généré par scripts/build-props-doc.js, cf. scripts dev / prebuild)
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

// Dossiers jamais explorés : dépendances, caches de build et rapports de test, qui
// contiennent des chemins sans rapport avec le dépôt.
const SCAN_SKIP_DIRS = new Set([
    'node_modules', '.git', '.next', '.next-docs', '.next-e2e', '.next-e2e-docs', 'out', 'out-site',
    'test-results', 'playwright-report', 'coverage', '.claude',
]);
const SCAN_SKIP_FILES = new Set(['package-lock.json']);
const SCAN_BINARY = /\.(png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|eot|pdf|mp4|webm|zip)$|\.tsbuildinfo$/i;

/**
 * Lists the files that will still exist at the end of the operation, with their content.
 *
 * Lit l'arbre tel qu'il sera, pas tel qu'il est : en simulation, les fichiers supprimés ou
 * renommés plus tôt sont écartés ou rebaptisés, et les contenus réécrits ou créés sont
 * lus depuis l'état virtuel. C'est ce qui rend les contrôles de `--dry-run` identiques à
 * ceux de l'exécution réelle.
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
 * Des dizaines de commentaires et de docstrings citent le chemin d'une route du site
 * (« cf. src/app/(site)/[locale]/layout.site.jsx »). Une fois les fichiers renommés, le
 * motif est sans ambiguïté — seuls les paragraphes qui EXPLIQUAIENT le suffixe auraient
 * pu en souffrir, et ils ont été réécrits avant ce passage (cf. renameSiteRoutes).
 */
function retargetSiteRouteReferences() {
    for (const { file, text } of survivingTextFiles()) {
        if (!isProjectFile(file)) continue;
        if (!text.match(SITE_ROUTE_REFERENCE)) continue;

        patchWith(file, (content) => content.replace(SITE_ROUTE_REFERENCE, '$1.jsx'));
    }
}

// Ce qui ne doit plus exister nulle part dans le projet d'un dépôt éjecté sans option : un
// suffixe de surface, ou la variable qui choisissait la surface.
const SURFACE_LEFTOVER = /\.(site|docs)\.jsx\b|process\.env\.SURFACE|\bSURFACE=|cf\. SURFACES/;

/**
 * Fails when a project file still refers to the surface machinery the eject removed.
 *
 * Filet du mode sans option : un fichier qui nomme encore `SURFACE` ou un suffixe de
 * surface a été ajouté au template sans que ce script le sache. Mieux vaut un échec en CI
 * qu'un dépôt éjecté dont les commentaires, ou pire les scripts, mentent.
 */
function assertNoSurfaceLeftovers() {
    const leftovers = survivingTextFiles()
        .filter(({ file, text }) => isProjectFile(file) && SURFACE_LEFTOVER.test(text))
        .map(({ file }) => file);

    if (leftovers.length > 0) {
        fail(
            `ces fichiers citent encore les surfaces du dépôt template : ${leftovers.join(', ')}. ` +
            'Ajoutez leur réécriture à scripts/eject.js.',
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
 * Ce dossier d'icônes ne figure dans aucun import, alias ni configuration du dépôt ; il
 * est resté d'une époque antérieure. La suppression n'est pourtant PAS présumée sûre : le
 * contrôle lit tous les fichiers texte qui survivront à l'eject et conserve le dossier,
 * avec un avertissement, au premier qui le cite. Doit s'exécuter EN DERNIER, une fois les
 * autres suppressions et réécritures faites, sans quoi il verrait des fichiers qui ne
 * seront plus là (le script lui-même, la prose du template…).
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
        `assets/ est conservé : il est cité par ${referrers.slice(0, 5).join(', ')}` +
        `${referrers.length > 5 ? `… (+${referrers.length - 5})` : ''}. Supprimez-le à la main s'il est inutile.`,
    );
    log('conservé', `assets/ (référencé par ${referrers.length} fichier${referrers.length > 1 ? 's' : ''})`);
}

/**
 * Replaces the template's README with a starter one and removes the script itself.
 *
 * @param {boolean} keepDocs - Whether the documentation machinery was kept.
 */
function finalise(keepDocs) {
    write('README.md', starterReadme(keepDocs));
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
 * Appelée deux fois pour une exécution réelle — à blanc d'abord, pour de bon ensuite —
 * et une seule pour `--dry-run`. L'ordre compte : le retour des références aux routes
 * renommées suit les suppressions (il ne lit que ce qui survit), et le contrôle des
 * références à `assets/` passe en dernier (cf. removeAssetsIfUnreferenced).
 */
function runOperations() {
    resetManifest();
    removeDemoBaselines();

    if (options.keepDocs) {
        keepDocsSurface();
    } else {
        removeDocsSurface();
        renameSiteRoutes();
        rewriteSharedAppComments();
        stripNextConfig();
        stripPlaywrightConfig();
    }

    removeTemplateProse(options.keepDocs);
    cleanGitignore(options.keepDocs);
    rewritePackageJson(options.keepDocs);
    rewriteWorkflows(options.keepDocs);
    rewriteConfigFiles(options.keepDocs);
    finalise(options.keepDocs);

    if (!options.keepDocs) {
        retargetSiteRouteReferences();
        assertNoSurfaceLeftovers();
    }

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
        console.log(`\nContrôle préalable : ${checked} opérations vérifiées à blanc, arbre intact.`);
    }

    console.log(`\neject — mode ${options.keepDocs ? '--keep-docs' : 'complet'}${options.dryRun ? ' (simulation)' : ''}`);
    console.log(
        options.keepDocs
            ? '  Le site devient la surface par défaut (`npm run dev`), la documentation reste\n  servie à part (`npm run dev:docs`) et son contenu est réduit à un squelette.'
            : '  Toute la surface de documentation est retirée : le dépôt ne sert plus que le site.',
    );
    console.log('  Le manifeste de démonstration est remplacé par un manifeste minimal.');
    console.log('  Cette opération est IRRÉVERSIBLE (hors `git checkout .`).');

    confirm();
    console.log('');

    try {
        runOperations();
    } catch (error) {
        // Les motifs ont tous été vérifiés : ce qui échoue ici est le système de fichiers
        // (droits, fichier verrouillé par un éditeur ou un antivirus sous Windows).
        console.error(`\neject : erreur système en cours d'exécution — ${error.message}`);
        console.error(
            "L'arbre est à moitié éjecté. Revenez en arrière avec `git checkout . && git clean -fd`, " +
            'puis relancez (fermez les programmes qui ouvrent le dépôt).\n',
        );
        process.exit(1);
    }

    console.log(`\n${performed.length} opérations${options.dryRun ? ' simulées' : ''}.`);

    for (const warning of warnings) console.warn(`\nAvertissement : ${warning}`);

    if (options.dryRun) {
        console.log('\nSimulation : rien n\'a été écrit.\n');
        return;
    }

    console.log(`
Terminé. Vos trois gestes suivants :

  1. npm install                      (les dépendances retirées disparaissent du lock)
  2. éditer config/site.config.json   (l'arbre de démonstration est conservé en
                                       config/site.config.example.json)
  3. cp .env.example .env.local       et renseigner NEXT_PUBLIC_API_URL

Puis « npm run dev » : votre site est servi sur http://localhost:3000${options.keepDocs ? ',\net « npm run dev:docs » sert la documentation sur http://localhost:3001' : ''}.
Relisez « git diff » avant de committer.
`);
}

if (require.main === module) {
    main();
}

module.exports = { MINIMAL_SITE_CONFIG, MINIMAL_HOME_CONTENT };
