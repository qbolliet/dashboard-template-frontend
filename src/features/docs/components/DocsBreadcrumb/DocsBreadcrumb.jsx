'use client';

// Importation des modules
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DOCS_PAGES } from '@docs/__docs__';
import { localeHomePath } from '@/utils/i18n/localePath';
import { useDocsLocale } from '../../providers/DocsLocaleProvider';
import { docsPathOf } from '../../utils/docsPath';
import { DOCS_LINK_PREFETCH } from '../../constants';
import './DocsBreadcrumb.scss';

// =================================================================
// DOCS BREADCRUMB — fil d'Ariane de la page courante
// =================================================================
// « Documentation / Section / Page ». La section est un LIBELLÉ, pas un lien : elle n'a
// pas de page propre (D3). Seule la racine de la doc dans la langue courante est cliquable.
//
// Importe DOCS_PAGES directement plutôt que de le recevoir en prop : le faire
// descendre depuis le layout serveur le sérialiserait dans la charge RSC de CHAQUE
// page, alors qu'un import le place dans un chunk JS unique, partagé et mis en cache
// par le navigateur. Ce module ne contient que des données — aucun MDX n'est tiré
// dans le bundle (cf. l'en-tête de docs/__docs__.js).

/**
 * Breadcrumb of the current documentation page.
 *
 * Renders nothing on the overview page, which has no ancestor to show.
 *
 * @returns {(JSX.Element|null)} The rendered breadcrumb, or null when there is nothing
 *   to situate.
 */
const DocsBreadcrumb = () => {
    const { locale, labels } = useDocsLocale();
    const path = docsPathOf(usePathname(), locale);
    const page = DOCS_PAGES[locale]?.[path];

    if (!page || path === '/') return null;

    return (
        <nav className="docs-breadcrumb" aria-label={labels.breadcrumb.label}>
            <ol className="docs-breadcrumb__list">
                <li className="docs-breadcrumb__item">
                    <Link prefetch={DOCS_LINK_PREFETCH} href={localeHomePath(locale)} className="docs-breadcrumb__link">
                        {labels.breadcrumb.root}
                    </Link>
                </li>

                {page.section && (
                    <li className="docs-breadcrumb__item">
                        <span className="docs-breadcrumb__section">{page.section.title}</span>
                    </li>
                )}

                {/* Le dernier maillon est la page courante : pas de lien vers soi-même,
                    mais un aria-current pour l'annoncer. */}
                <li className="docs-breadcrumb__item">
                    <span className="docs-breadcrumb__current" aria-current="page">{page.title}</span>
                </li>
            </ol>
        </nav>
    );
};

export default DocsBreadcrumb;
