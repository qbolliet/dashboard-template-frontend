// Importation des modules
import Callout from '../Callout/Callout';
import DocsCodeBlock from '../DocsCodeBlock/DocsCodeBlock';
import './DocsPage.scss';

// =================================================================
// DOCS PAGE — en-tête de page, bandeau de repli et corps rédigé
// =================================================================
// Server Component. Toutes les pages de la doc commencent de la même façon : le titre et
// la description viennent du FRONTMATTER (via l'index généré), jamais d'un `# Titre`
// écrit dans le MDX. C'est ce composant qui les
// rend, dans un <header> placé au-dessus de l'<article>.
//
// REPLI DE TRADUCTION. Une page absente dans la langue demandée est servie depuis la
// langue de référence : un <Callout> l'annonce DANS la langue demandée (il fait partie du
// chrome), et le titre, la description et l'<article> portent la langue du texte
// réellement servi (`lang="fr"` sur /en/…) pour que la synthèse vocale les lise avec la
// bonne phonétique. Le `lang` est donc posé élément par élément, et non sur le <header>,
// qui contient aussi le bandeau.
//
// <article class="docs-prose"> est la cible de toute la typographie du contenu rédigé :
// la feuille de DocsShell vise les balises NUES à l'intérieur, ce qui évite d'avoir à
// surcharger chaque balise dans src/mdx-components.jsx (qui ne s'occupe que du comportement).
//
// LIGNE D'INSTALLATION. Une page de composant ou de feature déclare son
// item de registry dans le frontmatter (`registryItem`) ; la route en dérive la commande
// `npx shadcn@latest add …` et la passe ici. Elle suit la description, dans le même bloc
// de code copiable que le reste de la doc : c'est la première chose qu'un lecteur convaincu
// par la description veut faire. Elle ne porte pas `lang` : une commande n'a pas de langue.
//
// MISE EN PAGE LARGE. Une page qui déclare `layout: wide` dans son frontmatter (section
// Pages : aperçus de pages complètes) porte `data-layout="wide"` sur son <article>. Le
// chrome est un layout qui ne connaît pas la page : c'est DocsShell.scss qui lit cet
// attribut par `:has()` pour masquer le sommaire et élargir la colonne de contenu.
//
// Mise en forme de l'en-tête : voir DocsPage.scss.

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
 * @param {string} [props.install] - Command installing the page's registry item, shown
 *   under the description. Absent on pages that document no item.
 * @param {{copy: string}} [props.installLabels] - Wording of the install line, in the page's
 *   language.
 * @param {'wide'} [props.layout] - Page layout, from the frontmatter. `wide` hides the
 *   table of contents and widens the content column.
 * @param {React.ReactNode} props.children - The rendered MDX body.
 * @returns {JSX.Element} The rendered page.
 */
const DocsPage = ({
    title,
    description,
    fallback = false,
    sourceLocale,
    fallbackLabels,
    install,
    installLabels,
    layout,
    children,
}) => {
    // Langue du texte servi, quand elle diffère de celle de la page.
    const servedLang = fallback ? sourceLocale : undefined;

    return (
        <>
            <header className="docs-page-header">
                <h1 className="docs-page-header__title" lang={servedLang}>{title}</h1>
                {description && <p className="docs-page-header__description" lang={servedLang}>{description}</p>}

                {install && (
                    <div className="docs-page-header__install">
                        <DocsCodeBlock code={install} lang="bash" copyLabel={installLabels?.copy} />
                    </div>
                )}

                {fallback && fallbackLabels && (
                    <Callout tone="info" title={fallbackLabels.title} className="docs-page-header__fallback">
                        {fallbackLabels.body}
                    </Callout>
                )}
            </header>

            <article className="docs-prose" lang={servedLang} data-layout={layout}>
                {children}
            </article>
        </>
    );
};

export default DocsPage;
