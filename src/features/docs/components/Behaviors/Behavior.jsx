// Importation des modules
import * as icons from '@/components/icons';

// =================================================================
// BEHAVIOR — une carte de la grille des comportements
// =================================================================
// Server Component. Rendu : un titre court précédé d'une pastille d'icône, puis une ou deux
// phrases (`.feat` de design-system/project/ds/tables.html). Styles : Behaviors.scss.
//
// L'ICÔNE EST NOMMÉE, pas passée en élément : une page MDX n'importe rien (§7 de
// DOCS_REFONTE_ARCHITECTURE.md), elle écrit `icon="TrendArrowIcon"`, le nom d'export de
// src/components/icons. Un nom inconnu n'est pas une erreur : la carte s'affiche sans
// pastille, ce qui se voit à la relecture sans casser le build d'une page entière.
//
// Le titre est un <h3> : il structure la page pour la navigation par titres des lecteurs
// d'écran. Il n'entre PAS dans le sommaire (seuls les `###` du Markdown et les <UseCase> y
// entrent) : huit cartes y noieraient les sections.

/**
 * One key-behavior card.
 *
 * @param {Object} props - Component props.
 * @param {string} props.title - Short card title, possibly nominal.
 * @param {string} [props.icon] - Export name of an icon of `@/components/icons`,
 *   e.g. `'TrendArrowIcon'`. Unknown names render no icon.
 * @param {React.ReactNode} props.children - One or two sentences.
 * @returns {JSX.Element} The rendered card.
 */
const Behavior = ({ title, icon, children }) => {
    const Icon = icon ? icons[icon] : undefined;

    return (
        <li className="docs-behavior">
            <h3 className="docs-behavior__title">
                {Icon && (
                    <span className="docs-behavior__icon" aria-hidden="true">
                        <Icon />
                    </span>
                )}
                {title}
            </h3>
            <div className="docs-behavior__body">{children}</div>
        </li>
    );
};

export default Behavior;
