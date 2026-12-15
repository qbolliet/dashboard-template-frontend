'use client';

// Importation des modules
import { usePathname, useRouter } from 'next/navigation';
import { LanguageSwitcher } from '@/features/i18n/components/LanguageSwitcher';
import { DOCS_PAGES } from '@docs/__docs__';
import { swapLocaleInPath } from '@/utils/i18n/localePath';
import { useDocsLocale } from '../../providers/DocsLocaleProvider';
import { docsPathOf } from '../../utils/docsPath';
import { translateAnchor } from '../../utils/translateAnchor';

// =================================================================
// DOCS LOCALE SWITCHER — changer la langue de la documentation sur place
// =================================================================
// Adaptateur entre la documentation et le sélecteur de présentation <LanguageSwitcher>
// (src/features/i18n/), comme <LocaleSwitcher> l'est pour le site. Il ne dessine rien.
//
// Les slugs sont IDENTIQUES dans toutes les langues (/fr/components/stat-card et
// /en/components/stat-card) : changer de langue revient à remplacer le premier segment
// du chemin. Les ancres, elles, dérivent des titres et se traduisent : l'ancre courante
// est remplacée par celle de la même section dans l'autre langue (cf.
// utils/translateAnchor.js), pour que le lecteur retrouve la section qu'il lisait.
// L'ancre n'est pas dans `usePathname()` : elle est relue dans `window.location.hash`
// au moment du choix, côté client.
//
// Une page qui n'existe pas encore dans la langue cible est servie dans la langue de
// référence avec un bandeau : le chemin existe toujours, jamais de 404.
//
// Le choix est mémorisé comme sur le site (`localStorage.locale` et cookie NEXT_LOCALE) :
// c'est ce que relit <LocaleRedirect> sur la porte d'entrée `/`.

/**
 * Language switcher of the documentation header.
 *
 * @param {Object} props - Component props.
 * @param {Array<{code: string, country: string, name: string}>} props.languages - Languages
 *   offered, with their flag country and native name — built by the `[locale]` layout.
 * @param {{button: string, list: string}} props.labels - Accessible labels of the switcher.
 * @returns {JSX.Element} The rendered switcher.
 */
const DocsLocaleSwitcher = ({ languages, labels }) => {
    const { locale } = useDocsLocale();
    const pathname = usePathname();
    const router = useRouter();
    const locales = languages.map((language) => language.code);

    /**
     * Navigates to the same page and section in another language.
     *
     * @param {string} next - Target locale code.
     */
    const switchTo = (next) => {
        if (next === locale || !locales.includes(next)) return;

        try {
            window.localStorage.setItem('locale', next);
            document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000; SameSite=Lax`;
        } catch {
            // Stockage refusé (navigation privée) : la bascule fonctionne quand même, seul
            // le souvenir du choix est perdu.
        }

        // `replace` et non `push`, comme LocaleProvider : les deux langues d'une même page
        // sont une seule étape de lecture dans l'historique.
        const path = docsPathOf(pathname, locale);
        const hash = translateAnchor(
            window.location.hash,
            DOCS_PAGES[locale]?.[path]?.headings,
            DOCS_PAGES[next]?.[path]?.headings,
        );
        router.replace(`${swapLocaleInPath(pathname, next, { locales })}${hash}`);
    };

    return (
        <LanguageSwitcher
            languages={languages}
            // Mode CONTRÔLÉ : la langue est décidée par l'URL, pas par un état client.
            value={locale}
            onChange={switchTo}
            size="sm"
            // Dernier contrôle avant le bouton de thème, près du bord droit : un menu
            // aligné à gauche déborderait de la fenêtre.
            menuAlign="right"
            labels={labels} />
    );
};

export default DocsLocaleSwitcher;
