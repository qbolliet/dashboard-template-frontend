// Importation des modules
import Link from 'next/link';
import { localizePath } from '@/utils/i18n/localePath';
import { withBasePath } from '@/utils/url/withBasePath';

// =================================================================
// CONTENT COMPONENTS — ce qu'une page de contenu rédigé peut afficher
// =================================================================
// Table passée au contenu compilé par @mdx-js/mdx (prop `components`). Deux usages :
//
//   1. REMPLACER une balise que le Markdown produit. `a` et `img` le sont ci-dessous,
//      parce que leur forme brute serait fausse sur ce site : un lien interne s'écrit
//      sans langue et doit en recevoir une ; une image locale doit recevoir le
//      sous-chemin de déploiement, que le HTML brut ne connaît pas.
//
//   2. OFFRIR des composants aux fichiers .mdx, qui les utilisent SANS import : une clé
//      `StatCard: StatCard` ici, et `<StatCard … />` s'écrit dans n'importe quelle page
//      .mdx. C'est le point d'extension prévu. Un fichier .md, lui, n'interprète pas le
//      JSX et ignore ces composants.
//
// Les composants sont rendus côté serveur avec le reste de la page ; un composant client
// ('use client') s'y ajoute comme ailleurs, il sera hydraté normalement.

/**
 * Builds the component map for the content of one page.
 *
 * @param {string} locale - Locale of the page, prepended to internal links.
 * @returns {Object<string, Function>} Components keyed by tag or by MDX name.
 */
export const contentComponents = (locale) => {
    /**
     * Link of the written content: internal paths are localized and client-routed.
     *
     * @param {Object} props - Props produced by the Markdown compiler.
     * @param {string} [props.href] - Link target as written by the author.
     * @returns {JSX.Element} A next/link for internal paths, a plain anchor otherwise.
     */
    const ContentLink = ({ href = '', ...props }) => {
        const localized = localizePath(href, locale);

        // Chemin du manifeste (« /a-propos ») : next/link ajoute lui-même le sous-chemin
        // de déploiement et route côté client. Tout le reste (URL externe, ancre, mailto)
        // reste une balise <a> ordinaire.
        return localized === href ? <a href={href} {...props} /> : <Link href={localized} {...props} />;
    };

    /**
     * Image of the written content, served from public/.
     *
     * @param {Object} props - Props produced by the Markdown compiler.
     * @param {string} [props.src] - Image path, e.g. '/images/methodologie.svg'.
     * @param {string} [props.alt] - Alternative text written in the Markdown.
     * @returns {JSX.Element} The image.
     */
    const ContentImage = ({ src, alt = '', ...props }) => (
        // Balise <img> et non next/image : les dimensions d'une image rédigée en Markdown
        // ne sont pas connues, et next/image les exige. Le sous-chemin de déploiement est
        // ajouté à la main, ce que next/image ne ferait pas non plus à l'export statique
        // (cf. src/utils/url/withBasePath.js).
        // eslint-disable-next-line @next/next/no-img-element
        <img src={withBasePath(src)} alt={alt} loading="lazy" {...props} />
    );

    return { a: ContentLink, img: ContentImage };
};
