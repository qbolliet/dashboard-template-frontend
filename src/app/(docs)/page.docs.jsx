// Importation des modules
import { LOCALES, DEFAULT_LOCALE } from '@/i18n/config';
import { withBasePath } from '@/utils/url/withBasePath';
import LocaleRedirect from '@/features/i18n/components/LocaleRedirect/LocaleRedirect';

// =================================================================
// / — porte d'entrée de la DOCUMENTATION, sans langue
// =================================================================
// Même mécanisme que la porte d'entrée du site ((site)/page.site.jsx, qui détaille les
// raisons) : l'export statique n'a ni serveur ni middleware, la langue est donc négociée
// dans le navigateur par <LocaleRedirect> — « choix mémorisé › langues du navigateur ›
// langue par défaut » —, avec des liens <noscript> pour qui n'exécute pas de script et
// `alternates.languages` pour les moteurs de recherche.
//
// Le choix mémorisé est le MÊME que sur le site (`localStorage.locale`) : le sélecteur de
// la doc l'écrit aussi, un lecteur qui lit en anglais retrouve l'anglais en revenant.

export const metadata = {
    // Pas d'indexation de la page de transit : c'est /<langue> qui porte le contenu.
    robots: { index: false, follow: true },
    alternates: {
        languages: {
            ...Object.fromEntries(LOCALES.map((code) => [code, `/${code}`])),
            'x-default': `/${DEFAULT_LOCALE}`,
        },
    },
};

/**
 * Language-negotiating entry point of the documentation.
 *
 * @returns {JSX.Element} The redirector, with its no-JavaScript fallback.
 */
const DocsEntryPage = () => (
    <main id="main-content">
        <LocaleRedirect />

        <noscript>
            <ul>
                {LOCALES.map((code) => (
                    <li key={code}>
                        {/* <a> et non <Link> : pas de routeur client dans un <noscript>,
                            donc basePath ajouté à la main (cf. withBasePath.js). */}
                        <a href={withBasePath(`/${code}`)} lang={code} hrefLang={code}>
                            {code}
                        </a>
                    </li>
                ))}
            </ul>
        </noscript>
    </main>
);

export default DocsEntryPage;
