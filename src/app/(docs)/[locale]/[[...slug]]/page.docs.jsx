// Importation des modules
import { notFound } from 'next/navigation';
import { DOCS_PAGES, DOCS_PATHS, REGISTRY_BASE_URL } from '@docs/__docs__';
import { DOCS_MODULES } from '@docs/__docs-pages__';
import { LOCALES, DEFAULT_LOCALE } from '@/i18n/config';
import { getDictionary } from '@/i18n/getDictionary';
import { localizePath } from '@/utils/i18n/localePath';
import DocsPage from '@/features/docs/components/DocsPage/DocsPage';
import { installCommand } from '@/features/docs/utils/installCommand';
import { mdxComponentsFor } from '@/mdx-components';

// =================================================================
// ROUTE ATTRAPE-TOUT — toutes les pages de la DOCUMENTATION, dans une langue
// =================================================================
// Le contenu rédigé vit dans docs/content/<langue>/**.mdx, hors de src/app/ : il n'y a
// donc pas un dossier de route par page. scripts/build-docs-index.js balaye ces fichiers
// et émet deux modules — l'index de métadonnées (@docs/__docs__) et la carte des
// chargeurs (@docs/__docs-pages__) —, que cette route consomme. Les deux sont rangés par
// langue PUIS par chemin sans langue : les slugs sont les mêmes partout.
//
// Le catch-all est OPTIONNEL (`[[...slug]]`) pour couvrir aussi /<langue>, qui est la
// Présentation de la documentation.
//
// REPLI : une page absente dans une langue est servie depuis la langue de référence.
// L'index le sait déjà (`fallback`, `sourceLocale`) et la carte des chargeurs pointe sur
// le fichier de référence : cette route n'a qu'à transmettre l'information à <DocsPage>,
// qui affiche le bandeau.
//
// Le chargement du MDX se fait par simple `await` du chargeur, ce composant étant un
// Server Component async : ni React.lazy, ni next/dynamic, ni Suspense. Le contenu MDX
// n'atteint jamais une frontière client, et en développement seule la page demandée est
// compilée.
//
// Aucun <main> ici : (docs)/[locale]/layout.docs.jsx le pose via <DocsShell>.

// Export statique : un chemin absent de generateStaticParams n'est pas rendu à la
// demande — il n'y a pas de serveur pour le produire — et sert le 404 global.
export const dynamicParams = false;

/**
 * Rebuilds the page path from the catch-all segments.
 *
 * @param {string[]} [slug] - Path segments. `undefined` at the root — the optional
 *   catch-all passes no parameter there.
 * @returns {string} The page path without its locale, '/' at the root.
 */
const toPath = (slug) => `/${(slug ?? []).join('/')}`;

/**
 * Enumerates the documentation pages of one language as route parameter sets.
 *
 * Generation is top-down: the `[locale]` layout enumerates the languages, and Next calls
 * this function once per language with that segment's value.
 *
 * @param {Object} props - Generation props.
 * @param {{locale: string}} props.params - Parameters of the parent segments.
 * @returns {Promise<Array<{slug: string[]}>>} One entry per page. The root is
 *   `{ slug: [] }` — omitting the key entirely would fail the build.
 */
export const generateStaticParams = async ({ params: { locale } }) =>
    DOCS_PATHS
        .filter((entry) => entry.locale === locale)
        .map(({ path }) => ({ slug: path === '/' ? [] : path.slice(1).split('/') }));

/**
 * Derives the page metadata from the generated index.
 *
 * The site title is not appended here: the root layout declares a `title.template`
 * that wraps whatever this returns.
 *
 * @param {Object} props - Route props.
 * @param {Promise<{locale: string, slug: string[]}>} props.params - Route parameters.
 * @returns {Promise<Object>} The Next metadata object for this page.
 */
export const generateMetadata = async ({ params }) => {
    const { locale, slug } = await params;
    const path = toPath(slug);
    const page = DOCS_PAGES[locale]?.[path];

    if (!page) {
        const dictionary = await getDictionary(locale);
        return { title: dictionary.notFound.title };
    }

    return {
        title: page.title,
        ...(page.description && { description: page.description }),
        // Les versions linguistiques d'une même page partagent son slug : toutes
        // existent, traduites ou servies en repli.
        alternates: {
            languages: {
                ...Object.fromEntries(LOCALES.map((code) => [code, localizePath(path, code)])),
                'x-default': localizePath(path, DEFAULT_LOCALE),
            },
        },
    };
};

/**
 * Renders one MDX documentation page.
 *
 * @param {Object} props - Route props.
 * @param {Promise<{locale: string, slug: string[]}>} props.params - Route parameters.
 * @returns {Promise<JSX.Element>} The rendered page.
 */
const DocsRoutePage = async ({ params }) => {
    const { locale, slug } = await params;
    const path = toPath(slug);
    const page = DOCS_PAGES[locale]?.[path];
    const load = DOCS_MODULES[locale]?.[path];

    // URL qui ne correspond à aucun fichier de docs/content/.
    if (!page || !load) notFound();

    const [{ default: Content }, dictionary] = await Promise.all([load(), getDictionary(locale)]);
    const labels = dictionary.docs;

    return (
        <DocsPage
            title={page.title}
            description={page.description}
            fallback={page.fallback}
            sourceLocale={page.sourceLocale}
            fallbackLabels={labels.fallback}
            // Pages Composants et Features : la ligne d'installation suit
            // la description dès que le frontmatter déclare l'item du registry.
            install={page.registryItem && installCommand(REGISTRY_BASE_URL, page.registryItem)}
            installLabels={labels.install}
            // Section Pages : sommaire masqué et colonne élargie (cf. DocsShell.scss).
            layout={page.layout}
        >
            <Content components={mdxComponentsFor(locale, labels)} />
        </DocsPage>
    );
};

export default DocsRoutePage;
