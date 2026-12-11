'use client';

// Importation des modules
import { Suspense } from 'react';
import { examples } from '@registry/__registry__';
import { REGISTRY_BASE_URL } from '@docs/__docs__';
import { interpolate } from '@/utils/i18n/interpolate';
import { useDocsLocale } from '../../providers/DocsLocaleProvider';
import { installCommand } from '../../utils/installCommand';
import PreviewFrame from '../PreviewFrame/PreviewFrame';
import DocsCodeBlock from '../DocsCodeBlock/DocsCodeBlock';
import DocsMissing from '../DocsMissing/DocsMissing';
import './PagePreview.scss';

// =================================================================
// PAGE PREVIEW — aperçu pleine largeur d'une page complète
// =================================================================
// Primitive de la section Pages. Elle montre un exemple du registry qui assemble une page
// entière (héro et cartes, filtre et onglets…), là où <ComponentPreview> montre un usage
// d'un seul composant.
//
// HAUTEUR FIXE, DÉFILEMENT INTERNE. Une page complète est plus haute que l'écran : le cadre
// garde une hauteur fixe (`--docs-page-preview-height`, réglable par la prop `height`) et
// c'est la zone intérieure qui défile. Le bouton de thème du cadre, en absolu sur le
// <figure>, reste ainsi dans son coin pendant le défilement.
//
// CODE REPLIÉ SOUS L'APERÇU, ET NON EN ONGLETS. Trois raisons :
//   • l'aperçu reste monté pendant la lecture du code : avec des onglets, le panneau
//     inactif est démonté, et le filtre appliqué dans un aperçu serait perdu à chaque
//     aller-retour ;
//   • le code d'une page complète compte plusieurs dizaines de lignes : replié, il
//     n'allonge pas la page tant que le lecteur ne le demande pas ;
//   • <details> / <summary> est natif : clavier, état ouvert/fermé annoncé et recherche
//     dans la page, sans JavaScript.
// Le bloc replié commence par la commande d'installation de l'exemple : chaque exemple est
// un item du registry. L'URL de base vient de l'index généré (@docs/__docs__), jamais
// d'une chaîne écrite ici.

/**
 * Full-width preview of a whole-page registry example, with its code folded below.
 *
 * @param {Object} props - Component props.
 * @param {string} props.example - Registry example name, e.g. `'page-detail'`.
 * @param {string} [props.height] - CSS length of the preview viewport, overriding the
 *   default `--docs-page-preview-height` (e.g. `'48rem'`).
 * @returns {JSX.Element} The rendered preview, or an explicit message for an unknown name.
 */
const PagePreview = ({ example: name, height }) => {
    const { locale, dictionary, operationLabels, labels } = useDocsLocale();
    const example = examples[name];

    if (!example) {
        return (
            <DocsMissing
                name={name}
                kind={labels.missing.example}
                available={Object.keys(examples).sort()}
                hint={labels.missing.exampleHint}
                labels={labels.missing} />
        );
    }

    const Example = example.component;
    const title = example.title ?? name;

    return (
        // Sans nom accessible propre : le cadre porte déjà « Aperçu de la page — titre »,
        // le répéter ici le ferait annoncer deux fois.
        <section className="docs-page-preview">
            <PreviewFrame
                label={interpolate(labels.pagePreview.frame, { title })}
                padded={false}
                style={height ? { '--docs-page-preview-height': height } : undefined}>
                {/* Zone qui défile : la page montrée y garde sa largeur réelle, et ses
                    propres marges (PageBody, Hero) comme sur le site. */}
                <div className="docs-page-preview__viewport">
                    {/* React.lazy impose une frontière de suspension : l'exemple n'est
                        chargé qu'à l'affichage de la page de doc qui le montre. */}
                    <Suspense fallback={<p className="docs-page-preview__loading">{labels.preview.loading}</p>}>
                        {/* Langue de la page, passée comme le site la passe : l'exemple
                            habille ses composants avec, son contenu reste tel quel. */}
                        <Example locale={locale} dictionary={dictionary} operationLabels={operationLabels} />
                    </Suspense>
                </div>
            </PreviewFrame>

            <details className="docs-page-preview__code">
                <summary className="docs-page-preview__summary">{labels.pagePreview.code}</summary>

                <div className="docs-page-preview__code-body">
                    <DocsCodeBlock
                        code={installCommand(REGISTRY_BASE_URL, name)}
                        lang="bash"
                        caption={labels.pagePreview.install}
                        copyLabel={labels.install.copy} />
                    <DocsCodeBlock
                        code={example.code}
                        lang="jsx"
                        caption={`registry/examples/${name}.jsx`}
                        copyLabel={interpolate(labels.copy.example, { name })} />
                </div>
            </details>
        </section>
    );
};

export default PagePreview;
