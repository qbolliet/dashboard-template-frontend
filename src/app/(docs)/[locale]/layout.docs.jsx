// Importation des modules
import { notFound } from 'next/navigation';
import siteConfig from '@config/site.config.json';
import operations from '@config/filter/operations.json';
import { DOCS_PAGES, DOCS_SECTIONS } from '@docs/__docs__';
import { LOCALES, DEFAULT_LOCALE, countryForLocale, isLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/getDictionary';
import { resolveLocalized } from '@/utils/i18n/resolveLocalized';
import { resolveOperationLabels } from '@/features/filter/utils/filterTypes';
import DocsLocaleProvider from '@/features/docs/providers/DocsLocaleProvider';
import DocsShell from '@/features/docs/components/DocsShell/DocsShell';
import { docsFontClassName } from './docsFonts';

// =================================================================
// LAYOUT (docs)/[locale] — chrome LOCALISÉ du site de documentation
// =================================================================
// Chrome entièrement distinct de celui de l'application : ni <Header> ni <Footer>, mais
// une barre supérieure propre, une sidebar de sections, un fil d'Ariane et un sommaire
// de page. Le seul élément partagé avec l'application est <ThemeToggleButton> — la
// documentation doit se lire en clair ET en sombre, ce qui en fait autant une
// démonstration du système de tokens qu'une commodité de lecture.
//
// LANGUE : la documentation est servie sous /<langue>/…, comme le site. Ce layout est
// sous le segment [locale] pour la même raison que celui du site : il affiche du texte, et
// seul un layout placé SOUS [locale] reçoit la langue. C'est aussi le seul endroit de la
// doc qui appelle `getDictionary` : le namespace `docs` descend ensuite en props vers les
// composants serveur et par <DocsLocaleProvider> vers les composants clients — aucun
// composant de src/features/docs/ n'importe src/i18n/.
//
// Le provider reçoit aussi les espaces de noms des COMPOSANTS (table, filter, chart…) et
// les libellés des opérations de filtre : les aperçus et les playgrounds les passent en
// props aux exemples, comme la route du site les passe aux gabarits. C'est ce qui habille
// un exemple dans la langue de la page sans que son code ne lise aucun contexte.
//
// Le groupe (docs) n'ajoute aucun segment d'URL. Le site piloté par le manifeste a la
// même forme d'URL et n'est jamais servi en même temps : le suffixe `.docs.jsx` de ce
// fichier n'en fait un layout que lorsque `SURFACE=docs` (cf. SURFACES dans next.config.ts).
//
// La police du code (JetBrains Mono) est chargée par ./docsFonts.js et posée sur la racine de
// <DocsShell> : elle ne concerne que la documentation, jamais <html> (cf. ce fichier).
//
// Le <main id="main-content"> est posé par <DocsShell>, une fois pour toutes les pages
// de documentation. Corollaire — la route [[...slug]] ne rend AUCUN <main>.

/**
 * Pre-renders the documentation chrome for every shipped language.
 *
 * @returns {Promise<Array<{locale: string}>>} One entry per shipped locale.
 */
export const generateStaticParams = async () => LOCALES.map((locale) => ({ locale }));

/**
 * Chrome of the documentation site, in one language.
 *
 * @param {Object} props - Layout props.
 * @param {React.ReactNode} props.children - The rendered MDX page.
 * @param {Promise<{locale: string}>} props.params - Route parameters (async since Next 15).
 * @returns {Promise<JSX.Element>} The wrapped page.
 */
const DocsLocaleLayout = async ({ children, params }) => {
    const { locale } = await params;

    if (!isLocale(locale)) notFound();

    const dictionary = await getDictionary(locale);
    const switcher = dictionary.localeSwitcher;

    // `docs` part déjà dans `labels` : inutile de le sérialiser deux fois vers le client.
    const { docs, ...componentDictionary } = dictionary;

    // Mêmes entrées que le sélecteur du site (LocaleSwitcher) : code, drapeau, nom de la
    // langue dans SA langue.
    const languages = LOCALES.map((code) => ({
        code,
        country: countryForLocale(code),
        name: switcher.names[code] ?? code,
    }));

    const home = DOCS_PAGES[locale]?.['/'];

    return (
        <DocsLocaleProvider
            locale={locale}
            defaultLocale={DEFAULT_LOCALE}
            labels={docs}
            dictionary={componentDictionary}
            operationLabels={resolveOperationLabels(operations, locale, DEFAULT_LOCALE)}>
            <DocsShell
                locale={locale}
                sections={DOCS_SECTIONS[locale] ?? []}
                home={home && { path: '/', title: home.title }}
                siteTitle={resolveLocalized(siteConfig.site.title, locale, DEFAULT_LOCALE)}
                labels={docs}
                themeLabels={dictionary.theme}
                languages={languages}
                switcherLabels={{ button: switcher.button, list: switcher.list }}
                className={docsFontClassName}
            >
                {children}
            </DocsShell>
        </DocsLocaleProvider>
    );
};

export default DocsLocaleLayout;
