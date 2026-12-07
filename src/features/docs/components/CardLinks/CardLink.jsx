// Importation des modules
import Link from 'next/link';
import ChevronIcon from '@/components/icons/ChevronIcon/ChevronIcon';
import { DOCS_LINK_PREFETCH } from '../../constants';
import './CardLinks.scss';

// =================================================================
// CARD LINK — une carte de la grille <CardLinks>
// =================================================================
// Server Component. Toute la carte est cliquable : le lien enveloppe le titre et la
// description, et son nom accessible est leur texte, dans cet ordre.
//
// LANGUE. Le rédacteur écrit un chemin SANS langue (`/components/stat-card`), comme pour
// un lien Markdown. Ce composant ne le préfixe pas lui-même : src/mdx-components.jsx lui
// passe un `href` déjà localisé (`mdxComponentsFor`), exactement comme au lien `a`.

/**
 * One card of a `<CardLinks>` grid.
 *
 * @param {Object} props - Component props.
 * @param {string} props.href - Target of the link (already localized for internal pages).
 * @param {string} props.title - Title of the card, in the page's language.
 * @param {React.ReactNode} [props.children] - Optional one-sentence description.
 * @returns {JSX.Element} The rendered card.
 */
const CardLink = ({ href, title, children }) => (
    <li className="docs-card-links__item">
        <Link prefetch={DOCS_LINK_PREFETCH} href={href} className="docs-card-link">
            <span className="docs-card-link__title">
                {title}
                <ChevronIcon direction="right" className="docs-card-link__arrow" />
            </span>
            {children && <span className="docs-card-link__description">{children}</span>}
        </Link>
    </li>
);

export default CardLink;
