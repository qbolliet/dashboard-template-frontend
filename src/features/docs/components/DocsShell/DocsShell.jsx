// Importation des modules
import SkipLink from '@/components/common/SkipLink/SkipLink';
import DocsHeader from '../DocsHeader/DocsHeader';
import DocsSidebar from '../DocsSidebar/DocsSidebar';
import DocsBreadcrumb from '../DocsBreadcrumb/DocsBreadcrumb';
import DocsToc from '../DocsToc/DocsToc';
import DocsPagination from '../DocsPagination/DocsPagination';
import './DocsShell.scss';

// =================================================================
// DOCS SHELL — enveloppe complète du site de documentation
// =================================================================
// Server Component : mise en page pure, il ne fait que composer. Quatre de ses enfants
// sont des composants clients parce qu'ils ont besoin du chemin courant ; les composer
// depuis un Server Component ne le rend pas client lui-même, et le contenu MDX qu'il
// enveloppe reste donc entièrement rendu côté serveur.
//
// LANGUE. La doc est servie sous /<langue>/… : le layout [locale] passe ici la langue et
// des libellés déjà traduits, et pose autour <DocsLocaleProvider>, où les composants
// clients du chrome lisent les leurs. Aucun texte n'est écrit en dur ici. `lang` est posé
// sur la racine : c'est la langue de cette partie du document (WCAG 3.1.2), le layout
// racine, au-dessus de [locale], ne pouvant pas l'écrire sur <html>.
//
// C'est ICI qu'est posé le <main id="main-content">, une fois pour toutes les pages de
// documentation. L'en-tête de page et l'<article class="docs-prose"> sont rendus par la
// route, via <DocsPage> : ils dépendent de la page (titre, repli de traduction), que ce
// layout ne connaît pas.

/**
 * Full chrome of the documentation site.
 *
 * @param {Object} props - Component props.
 * @param {string} props.locale - Current documentation locale.
 * @param {Array<Object>} props.sections - Sidebar sections of this locale, from the generated index.
 * @param {{path: string, title: string}} [props.home] - The overview page, listed first in the sidebar.
 * @param {string} props.siteTitle - Site title, already resolved in `locale`.
 * @param {Object} props.labels - The `docs` dictionary namespace of `locale`.
 * @param {Object} [props.themeLabels] - Labels of the theme toggle button.
 * @param {Array<{code: string, country: string, name: string}>} props.languages - Languages
 *   offered by the language switcher.
 * @param {{button: string, list: string}} props.switcherLabels - Labels of the language switcher.
 * @param {string} [props.className] - Extra class names for the root, e.g. the next/font variable
 *   classes that define `--font-jetbrains-mono` (the variable must live on this element).
 * @param {React.ReactNode} props.children - The rendered page.
 * @returns {JSX.Element} The wrapped page.
 */
const DocsShell = ({
    locale,
    sections = [],
    home,
    siteTitle,
    labels,
    themeLabels,
    languages,
    switcherLabels,
    className,
    children,
}) => (
    <div className={className ? `docs-shell ${className}` : 'docs-shell'} lang={locale}>
        <SkipLink href="#main-content">{labels.skipLink}</SkipLink>

        <DocsHeader
            locale={locale}
            siteTitle={siteTitle}
            badge={labels.badge}
            themeLabels={themeLabels}
            languages={languages}
            switcherLabels={switcherLabels} />

        <div className="docs-shell__body">
            <aside className="docs-shell__sidebar">
                <DocsSidebar sections={sections} home={home} />
            </aside>

            <main id="main-content" className="docs-shell__main">
                <DocsBreadcrumb />

                {children}

                <DocsPagination />
            </main>

            {/* Le sommaire est hors du <main> : c'est une aide à la navigation dans la
                page, pas son contenu. Il disparaît sous le point de rupture « large ». */}
            <aside className="docs-shell__toc">
                <DocsToc />
            </aside>
        </div>
    </div>
);

export default DocsShell;
