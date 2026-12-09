// Importation des modules
import Link from 'next/link';
import { slugify } from '@/utils/format/slugify';
import { localizePath } from '@/utils/i18n/localePath';
import { isDocsLink } from '@/features/docs/utils/docsLinks';
import Callout from '@/features/docs/components/Callout/Callout';
import Steps from '@/features/docs/components/Steps/Steps';
import Step from '@/features/docs/components/Steps/Step';
import CardLinks from '@/features/docs/components/CardLinks/CardLinks';
import CardLink from '@/features/docs/components/CardLinks/CardLink';
import Behaviors from '@/features/docs/components/Behaviors/Behaviors';
import Behavior from '@/features/docs/components/Behaviors/Behavior';
import UseCase from '@/features/docs/components/UseCase/UseCase';
import ComponentPlayground from '@/features/docs/components/ComponentPlayground/ComponentPlayground';
import ComponentPreview from '@/features/docs/components/ComponentPreview/ComponentPreview';
import ComponentPreviewSource from '@/features/docs/components/ComponentPreview/ComponentPreviewSource';
import IconGallery from '@/features/docs/components/IconGallery/IconGallery';
import PagePreview from '@/features/docs/components/PagePreview/PagePreview';
import DocsCodeBlock from '@/features/docs/components/DocsCodeBlock/DocsCodeBlock';
import PropsTable from '@/features/docs/components/PropsTable/PropsTable';
import TokenCascade from '@/features/docs/components/TokenCascade/TokenCascade';
import TokenPlayground from '@/features/docs/components/TokenPlayground/TokenPlayground';
import ColorRoles from '@/features/docs/components/foundations/ColorRoles';
import ColorScale from '@/features/docs/components/foundations/ColorScale';
import ThemeComparison from '@/features/docs/components/foundations/ThemeComparison';
import FontFamilies from '@/features/docs/components/foundations/FontFamilies';
import TypeScale from '@/features/docs/components/foundations/TypeScale';
import FontWeights from '@/features/docs/components/foundations/FontWeights';
import LineHeights from '@/features/docs/components/foundations/LineHeights';
import TypeInContext from '@/features/docs/components/foundations/TypeInContext';
import SpacingScale from '@/features/docs/components/foundations/SpacingScale';
import RadiusScale from '@/features/docs/components/foundations/RadiusScale';
import ShadowScale from '@/features/docs/components/foundations/ShadowScale';
import TransitionScale from '@/features/docs/components/foundations/TransitionScale';
import ZIndexScale from '@/features/docs/components/foundations/ZIndexScale';
import TokenComposition from '@/features/docs/components/foundations/TokenComposition';

// =================================================================
// MDX COMPONENTS — correspondance balises MDX → composants du projet
// =================================================================
// Convention Next : ce fichier est résolu automatiquement (racine du projet ou src/),
// et son `useMDXComponents` est injecté dans CHAQUE module .mdx compilé, via l'option
// providerImportSource posée par @next/mdx.
//
// Aucune directive 'use client' : ce sont des Server Components. Le contenu rédigé de
// la documentation ne part donc jamais dans le bundle navigateur.
//
// La typographie du corps de texte n'est PAS faite ici : <DocsPage> enveloppe le contenu
// dans <article class="docs-prose"> et la feuille de style vise les balises nues. On ne
// surcharge donc que ce qui demande du COMPORTEMENT :
//   • les titres, pour poser un `id` d'ancre que le sommaire puisse viser ;
//   • les liens internes, pour passer par <Link> (préchargement + basePath) ;
//   • les tableaux, pour réutiliser la feuille partagée des tables d'API ;
//   • les blocs de code balisés, pour les rendre COLORÉS et COPIABLES.
//
// PRIMITIVES MDX — catalogue FERMÉ.
// Une page MDX n'utilise que du Markdown et les composants ci-dessous : pas de HTML brut,
// pas d'attribut `style`, pas de classe ad hoc. Un besoin hors catalogue s'ajoute ICI
// (composant dans src/features/docs/components/, ligne dans ce tableau),
// jamais dans une page. Tenir ce tableau à jour à chaque ajout.
//
//   | Primitive                                   | Rôle                                         | Rendu   |
//   |---------------------------------------------|----------------------------------------------|---------|
//   | <Callout tone="…" title?>                   | Note, astuce, mise en garde (1-2 phrases).   | serveur |
//   |   tone : info (défaut), tip, warning        |                                              |         |
//   | <Steps> + <Step title="…">                  | Procédure numérotée.                         | serveur |
//   | <CardLinks> + <CardLink href title>         | Grille de liens vers d'autres pages.         | serveur |
//   | <Behaviors> + <Behavior icon? title="…">    | Cartes « comportements clés » (2 à 8).       | serveur |
//   |   icon : nom d'export de @/components/icons |                                              |         |
//   | ```lang title="fichier"                     | Bloc de code légendé (nom de fichier).       | serveur |
//   | <ComponentPlayground name="…">              | Contrôles, rendu en direct, code généré.     | client  |
//   | <UseCase title="…" example="…">             | Usage : h3 du sommaire, texte, exemple figé. | serveur |
//   | <ComponentPreview name="…">                 | Exemple figé, onglets Aperçu / Code.         | client  |
//   | <ComponentPreviewSource name="…">           | Code seul d'un exemple du registry.          | client  |
//   | <PropsTable name="…">                       | Table des props, générée.                    | serveur |
//   | <IconGallery>                               | Toutes les icônes, import copiable au clic.  | client  |
//   | <PagePreview example="…" height?>           | Page complète, défilante, code replié.       | client  |
//   | <TokenCascade>                              | Schéma de la cascade des tokens.             | serveur |
//   | <TokenPlayground …>                         | Surcharge de tokens en direct.               | client  |
//   | <ColorRoles>, <ColorScale>,                 | Planches du design system : valeurs lues     | serveur |
//   |   <ThemeComparison>, <FontFamilies>,        |   dans docs/__tokens-global__.json, textes   |         |
//   |   <TypeScale>, <FontWeights>,               |   d'usage et libellés passés en props par    |         |
//   |   <LineHeights>, <TypeInContext>,           |   la page.                                   |         |
//   |   <SpacingScale>, <RadiusScale>,            |                                              |         |
//   |   <ShadowScale>, <TransitionScale>,         |                                              |         |
//   |   <ZIndexScale>, <TokenComposition>         |                                              |         |
//
// GABARIT DES PAGES COMPOSANTS ET FEATURES : docs/content/_TEMPLATE.component.mdx montre,
// commentée, la structure attendue (en-tête, Aperçu, Comportements, Usages, API).
//
// LANGUE. `useMDXComponents` ne connaît pas la langue de la page (il est appelé par le
// module MDX lui-même). La route de la documentation passe donc en plus, par la prop
// `components` de chaque page, la carte de `mdxComponentsFor(locale, labels)` : liens
// internes préfixés par /<langue> et <PropsTable> lié à ses libellés. Ces surcharges
// l'emportent sur la carte par défaut.

/**
 * Flattens an MDX children tree down to plain text.
 *
 * @param {React.ReactNode} node - Any MDX child.
 * @returns {string} The concatenated text content.
 */
const toText = (node) => {
    if (node === null || node === undefined || typeof node === 'boolean') return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(toText).join('');
    return toText(node.props?.children);
};

/**
 * Builds a heading component deriving its anchor id from its own text.
 *
 * The id MUST come from the same `slugify` as scripts/build-docs-index.js: c'est le
 * seul contrat qui garantit que les entrées du sommaire pointent sur des ancres qui
 * existent réellement. Changer l'un sans l'autre casse la navigation intra-page en
 * silence — rien ne lève d'erreur, les liens ne font simplement plus rien.
 *
 * @param {string} Tag - The intrinsic heading tag ('h2', 'h3'…).
 * @returns {Function} The heading component.
 */
const anchoredHeading = (Tag) => {
    const Heading = ({ children, id, ...props }) => (
        <Tag id={id ?? slugify(toText(children))} {...props}>{children}</Tag>
    );
    Heading.displayName = `Mdx${Tag.toUpperCase()}`;
    return Heading;
};

/**
 * Renders a fenced code block through the documentation's own code surface.
 *
 * MDX compiles ```scss … ``` to `<pre><code className="language-scss">`. Routing it to
 * <DocsCodeBlock> gives every snippet of the site the copy button and the syntax
 * colouring the registry examples already had — a documentation whose whole subject is
 * "copy this snippet into your stylesheet" cannot ship snippets that are not copyable.
 *
 * A fence without a language, or a <pre> that does not wrap a <code>, falls back to the
 * plain tag styled by `.docs-prose`. A fence written ```js title="path/to/file.js" shows
 * that title as the caption of the block.
 *
 * @param {Object} props - Props MDX passes to the `pre` tag.
 * @param {React.ReactNode} props.children - The `<code>` element MDX nested inside.
 * @returns {JSX.Element} The rendered code block.
 */
const MdxPre = ({ children, ...props }) => {
    const code = children?.props;
    if (!code || typeof code.children !== 'string') return <pre {...props}>{children}</pre>;

    const language = /language-([\w-]+)/.exec(code.className ?? '');

    return (
        <DocsCodeBlock
            // MDX conserve le saut de ligne final de la clôture ```, qui ajouterait une
            // ligne vide au bas de chaque bloc.
            code={code.children.replace(/\n$/, '')}
            lang={language ? language[1] : 'text'}
            // Légende posée par rehypeCodeCaption à partir de ```js title="fichier".
            caption={code['data-caption']} />
    );
};

/**
 * Renders an MDX link: internal links through <Link>, others as plain anchors.
 *
 * @param {Object} props - Props MDX passes to the `a` tag.
 * @param {string} [props.href] - Link target.
 * @param {React.ReactNode} props.children - Link text.
 * @returns {JSX.Element} The rendered link.
 */
const MdxLink = ({ href = '', children, ...props }) =>
    href.startsWith('/')
        ? <Link href={href} {...props}>{children}</Link>
        : (
            <a
                href={href}
                rel="noreferrer noopener"
                target={href.startsWith('http') ? '_blank' : undefined}
                {...props}
            >
                {children}
            </a>
        );

/**
 * Maps MDX tags to this project's components.
 *
 * @param {Object} [components] - Per-file overrides passed by MDX.
 * @returns {Object} The merged component map.
 */
export function useMDXComponents(components) {
    return {
        // h1 n'est délibérément pas surchargé : c'est le titre de la page, rien ne
        // pointe dessus.
        h2: anchoredHeading('h2'),
        h3: anchoredHeading('h3'),

        a: MdxLink,

        // Réutilise la feuille partagée des tables d'API (src/styles/pages/_api-table.scss),
        // importée par DocsShell.scss : `.api-card-scroll` porte la bordure et le
        // défilement horizontal (une table large défile dans son cadre, jamais la page),
        // `.docs-prose-table` règle le corps des cellules pour la lecture (DocsShell.scss).
        table: (props) => (
            <div className="api-card-scroll">
                <table className="api-table docs-prose-table" {...props} />
            </div>
        ),

        pre: MdxPre,

        // ===== PRIMITIVES DE RÉDACTION =====
        // Server Components. <CardLink> reçoit ici son `href` tel qu'écrit ; la carte liée à
        // la langue de la page vient de `mdxComponentsFor` (ci-dessous).
        Callout,
        Steps,
        Step,
        CardLinks,
        CardLink,
        Behaviors,
        Behavior,
        // Rend un h3 relevé dans le sommaire par scripts/lib/docsIndex.js, puis un
        // <ComponentPreview> (client) de l'exemple nommé.
        UseCase,

        // ===== SURFACES DE DÉMONSTRATION =====
        // Disponibles dans toutes les pages rédigées sans import : le MDX ne sait pas
        // importer, et exiger un import par page serait une ligne de bruit à chaque fois.
        // Ce sont des composants CLIENTS référencés depuis un module serveur, ce qui est
        // la composition normale — ce fichier reste un Server Component.
        ComponentPlayground,
        ComponentPreview,
        ComponentPreviewSource,
        // Liste lue dans le baril des icônes : rien à tenir à jour dans la page.
        IconGallery,
        // Section Pages : un exemple du registry qui assemble une page entière.
        PagePreview,

        // ===== SURFACES GÉNÉRÉES DES PAGES DE COMPOSANTS =====
        // Server Component, contrairement aux surfaces ci-dessus : la table est
        // lue dans docs/__props__.json à la génération de la page et n'a aucun état.
        // Ses libellés lui sont liés par `mdxComponentsFor` (ci-dessous).
        PropsTable,

        // ===== SURFACES DE LA SECTION « DESIGN SYSTEM » =====
        // TokenCascade est un Server Component, TokenPlayground un composant client.
        TokenCascade,
        TokenPlayground,
        // Planches : Server Components qui lisent docs/__tokens-global__.json à la
        // génération de la page. Les textes d'usage arrivent en props depuis le MDX.
        ColorRoles,
        ColorScale,
        ThemeComparison,
        FontFamilies,
        TypeScale,
        FontWeights,
        LineHeights,
        TypeInContext,
        SpacingScale,
        RadiusScale,
        ShadowScale,
        TransitionScale,
        ZIndexScale,
        TokenComposition,

        // En DERNIER : les surcharges par fichier l'emportent.
        ...components,
    };
}

/**
 * Locale-bound overrides of the MDX component map, for one documentation page.
 *
 * Passed by the documentation route as the `components` prop of the MDX module, which
 * MDX merges over `useMDXComponents`.
 *
 * @param {string} locale - Language of the page being rendered.
 * @param {Object} labels - The `docs` dictionary namespace of `locale`.
 * @returns {Object} The overriding component map.
 */
export const mdxComponentsFor = (locale, labels) => {
    /**
     * Link of a documentation page: the content writes paths WITHOUT locale, the
     * locale of the page being read is prepended here.
     *
     * @param {Object} props - Props MDX passes to the `a` tag.
     * @returns {JSX.Element} The rendered link.
     */
    const LocalizedLink = ({ href = '', ...props }) => (
        // Seuls les liens de page de doc sont préfixés : un fichier de public/
        // (`/images/schema.svg`) n'existe qu'une fois, sans langue.
        <MdxLink href={isDocsLink(href) ? localizePath(href, locale) : href} {...props} />
    );

    /**
     * PropsTable bound to the labels of the page's language.
     *
     * @param {Object} props - Props written in the MDX.
     * @returns {JSX.Element} The rendered table.
     */
    const LocalizedPropsTable = (props) => <PropsTable labels={labels} {...props} />;

    /**
     * CardLink whose internal target gets the page's locale, like a Markdown link.
     *
     * @param {Object} props - Props written in the MDX.
     * @param {string} [props.href] - Target, written without locale.
     * @returns {JSX.Element} The rendered card.
     */
    const LocalizedCardLink = ({ href = '', ...props }) => (
        <CardLink href={isDocsLink(href) ? localizePath(href, locale) : href} {...props} />
    );

    return { a: LocalizedLink, PropsTable: LocalizedPropsTable, CardLink: LocalizedCardLink };
};
