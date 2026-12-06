// Importation des modules
import DocsFallbackNotice from '../DocsFallbackNotice/DocsFallbackNotice';
import './DocsPage.scss';

// =================================================================
// DOCS PAGE — en-tête de page, bandeau de repli et corps rédigé
// =================================================================
// Server Component. Toutes les pages de la doc commencent de la même façon : le titre et
// la description viennent du FRONTMATTER (via l'index généré), jamais d'un `# Titre`
// écrit dans le MDX (§3.1 de l'architecture de la refonte). C'est ce composant qui les
// rend, dans un <header> placé au-dessus de l'<article>.
//
// REPLI DE TRADUCTION (D8). Une page absente dans la langue demandée est servie depuis la
// langue de référence : le bandeau l'annonce DANS la langue demandée (il fait partie du
// chrome), et l'<article> porte la langue du texte réellement servi (`lang="fr"` sur
// /en/…) pour que la synthèse vocale le lise avec la bonne phonétique.
//
// <article class="docs-prose"> est la cible de toute la typographie du contenu rédigé :
// la feuille de DocsShell vise les balises NUES à l'intérieur, ce qui évite d'avoir à
// surcharger chaque balise dans src/mdx-components.jsx (qui ne s'occupe que du comportement).
//
// Rendu volontairement sobre : la mise en forme de l'en-tête (§6.1) vient ensuite.

/**
 * Header, translation notice and body of one documentation page.
 *
 * @param {Object} props - Component props.
 * @param {string} props.title - Page title, from the frontmatter.
 * @param {string} [props.description] - One-sentence summary, from the frontmatter.
 * @param {boolean} [props.fallback=false] - Whether the body is served in another
 *   language than the page's, for lack of a translation.
 * @param {string} [props.sourceLocale] - Language of the body actually served.
 * @param {{title: string, body: string}} [props.fallbackLabels] - Wording of the notice,
 *   in the page's language.
 * @param {React.ReactNode} props.children - The rendered MDX body.
 * @returns {JSX.Element} The rendered page.
 */
const DocsPage = ({ title, description, fallback = false, sourceLocale, fallbackLabels, children }) => (
    <>
        <header className="docs-page-header" lang={fallback ? sourceLocale : undefined}>
            <h1 className="docs-page-header__title">{title}</h1>
            {description && <p className="docs-page-header__description">{description}</p>}
        </header>

        {fallback && fallbackLabels && (
            <DocsFallbackNotice title={fallbackLabels.title}>{fallbackLabels.body}</DocsFallbackNotice>
        )}

        <article className="docs-prose" lang={fallback ? sourceLocale : undefined}>
            {children}
        </article>
    </>
);

export default DocsPage;
