// Importation des modules
import Link from 'next/link';
import Image from 'next/image';
import ThemeToggleButton from '@/features/theme/components/ThemeToggleButton/ThemeToggleButton';
import { localeHomePath } from '@/utils/i18n/localePath';
import { withBasePath } from '@/utils/url/withBasePath';
import DocsLocaleSwitcher from '../DocsLocaleSwitcher/DocsLocaleSwitcher';
import { DOCS_LINK_PREFETCH } from '../../constants';
import './DocsHeader.scss';

// =================================================================
// DOCS HEADER — bandeau supérieur du site de documentation
// =================================================================
// Server Component : il n'a aucun état propre. Les deux îlots interactifs sont le
// sélecteur de langue et <ThemeToggleButton>, qui portent leur propre directive
// 'use client'.
//
// C'est le composant EXISTANT du bouton de thème de l'application qui est réutilisé, pas
// une copie : la documentation doit se lire en clair ET en sombre, et le fait qu'elle
// bascule avec le même bouton que l'application est en soi une démonstration du système
// de tokens — si un tiers change la palette, il le voit ici en premier.
//
// Ce bandeau ne réutilise PAS <Header> lui-même : celui-là rend l'arbre de navigation
// du manifeste, qui décrit le site et n'a rien à dire sur la documentation.
//
// Tout le texte arrive en props, déjà traduit par le layout [locale] : ce composant
// n'importe pas src/i18n/ (règle de CLAUDE.md).

/**
 * Top bar of the documentation site.
 *
 * @param {Object} props - Component props.
 * @param {string} props.locale - Current documentation locale.
 * @param {string} props.siteTitle - Site title, already resolved in `locale`.
 * @param {string} props.badge - Text of the badge following the title.
 * @param {Object} [props.themeLabels] - Labels of the theme toggle button.
 * @param {Array<{code: string, country: string, name: string}>} props.languages - Languages
 *   offered by the language switcher.
 * @param {{button: string, list: string}} props.switcherLabels - Labels of the language switcher.
 * @returns {JSX.Element} The rendered documentation header.
 */
const DocsHeader = ({ locale, siteTitle, badge, themeLabels, languages, switcherLabels }) => (
    <header className="docs-header">
        <Link prefetch={DOCS_LINK_PREFETCH} href={localeHomePath(locale)} className="docs-header__brand">
            {/* alt vide : le logo est décoratif ici, le nom du site le suit en texte.
                Pas de className="logo" — cette classe est stylée par Header.scss, qui
                n'est pas chargée dans la branche (docs). */}
            <Image src={withBasePath("/logo.svg")} alt="" className="docs-header__logo" width={32} height={32} />
            <span className="docs-header__title">{siteTitle}</span>
            <span className="docs-header__badge">{badge}</span>
        </Link>

        {/* Groupe d'actions à droite : langue, puis thème (§6.2 de l'architecture de la
            refonte). Un <div> et non un <nav> : ce ne sont pas des liens de navigation. */}
        <div className="docs-header__actions">
            <DocsLocaleSwitcher languages={languages} labels={switcherLabels} />
            <ThemeToggleButton labels={themeLabels} />
        </div>
    </header>
);

export default DocsHeader;
