'use client';

// Importation des modules
import { createContext, useContext, useEffect } from 'react';

// =================================================================
// DOCS LOCALE PROVIDER — langue et libellés du chrome de la documentation
// =================================================================
// La documentation est servie sous /<langue>/… : le layout src/app/(docs)/[locale]/ lit
// la langue dans l'URL, charge le dictionnaire et pose ce provider. Les composants
// CLIENTS du chrome (sidebar, fil d'Ariane, sommaire, pagination, cadres d'aperçu,
// playgrounds, boutons de copie) y lisent leur langue et leurs libellés ; les Server
// Components, que le contexte ne traverse pas, les reçoivent en props.
//
// Ce fichier n'importe PAS src/i18n/ — règle de CLAUDE.md : la couche i18n remplit les
// composants, jamais l'inverse. Les libellés arrivent déjà résolus (`dictionary.docs`).
//
// `dictionary` (les espaces de noms des composants) et `operationLabels` ne servent pas
// au chrome : <ComponentPreview>, <PagePreview> et <ComponentPlayground> les passent EN
// PROPS aux exemples et aux playgrounds. Les composants montrés ne lisent jamais ce
// contexte — un exemple installé seul, rendu sans props, garde ses défauts anglais.
//
// Même rôle que LocaleProvider (src/features/i18n/) pour le site, sans `setLocale` : le
// changement de langue de la doc est l'affaire de <DocsLocaleSwitcher>, qui n'a besoin
// que du chemin courant.

const DocsLocaleContext = createContext(null);

/**
 * Provides the documentation locale and the chrome labels to client components.
 *
 * @param {Object} props - Component props.
 * @param {string} props.locale - Current locale, from the `[locale]` route segment.
 * @param {string} props.defaultLocale - Reference locale of the documentation, used to
 *   resolve `{ fr, en }` playground labels missing a translation.
 * @param {Object} props.labels - The `docs` namespace of the locale's dictionary.
 * @param {Object} props.dictionary - The other namespaces of the locale's dictionary
 *   (`table`, `filter`, `chart`…), handed to examples and playgrounds as props.
 * @param {Object<string, string>} props.operationLabels - Filter operation labels in the
 *   locale, handed to the filter examples and playgrounds.
 * @param {React.ReactNode} props.children - The documentation subtree.
 * @returns {JSX.Element} The provider wrapping its children.
 */
const DocsLocaleProvider = ({ locale, defaultLocale, labels, dictionary, operationLabels, children }) => {
    // <html lang> est écrit par le layout racine, qui ne connaît pas la langue : le script
    // inline du <head> le corrige au chargement, cet effet le maintient lors des
    // navigations clientes (changement de langue par le sélecteur compris).
    useEffect(() => {
        document.documentElement.lang = locale;
    }, [locale]);

    return (
        <DocsLocaleContext.Provider value={{ locale, defaultLocale, labels, dictionary, operationLabels }}>
            {children}
        </DocsLocaleContext.Provider>
    );
};

/**
 * Reads the documentation locale, the chrome labels and what examples receive.
 *
 * @returns {{locale: string, defaultLocale: string, labels: Object, dictionary: Object,
 *   operationLabels: Object<string, string>}} The context value.
 * @throws {Error} If used outside of a DocsLocaleProvider.
 */
export const useDocsLocale = () => {
    const context = useContext(DocsLocaleContext);

    if (context === null) {
        throw new Error('useDocsLocale must be used within a DocsLocaleProvider');
    }

    return context;
};

export default DocsLocaleProvider;
