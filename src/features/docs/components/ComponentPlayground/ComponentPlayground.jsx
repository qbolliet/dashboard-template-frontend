'use client';

// Importation des modules
import { Suspense, use, useState } from 'react';
import { PLAYGROUND_MODULES } from '@docs/playgrounds';
import { interpolate } from '@/utils/i18n/interpolate';
import { serializeJsx, unwrapExpr, defaultsOf } from '../../utils/serializeJsx';
import { localizeText } from '../../utils/localizeText';
import { useDocsLocale } from '../../providers/DocsLocaleProvider';
import PlaygroundControlPanel from '../PlaygroundControls/PlaygroundControlPanel';
import PreviewFrame from '../PreviewFrame/PreviewFrame';
import DocsCodeBlock from '../DocsCodeBlock/DocsCodeBlock';
import DocsMissing from '../DocsMissing/DocsMissing';
import './ComponentPlayground.scss';

// =================================================================
// COMPONENT PLAYGROUND — contrôles, rendu en direct, code généré
// =================================================================
// Répond à « que fait ce composant si je change ce paramètre ? » — à ne pas confondre
// avec <ComponentPreview>, qui montre un cas d'usage figé.
//
// DISPOSITION (§8.1 bloc 2 et §8.2 de DOCS_REFONTE_ARCHITECTURE.md) : une pile verticale —
// la barre de contrôles en haut, puis le rendu dans un <PreviewFrame> pleine largeur, puis
// le code généré. Le rendu garde toute la largeur de la colonne : un graphique ou un
// tableau s'y lit comme dans une vraie page, et le code, en dessous, n'a plus à se
// replier dans une demi-colonne.
//
// Un schéma de docs/playgrounds/*.jsx alimente À LA FOIS le rendu des contrôles et le
// sérialiseur. C'est le point important : une seule déclaration, donc aucun risque que
// les contrôles affichés et le code affiché divergent.
//
// INVARIANT — ON SÉRIALISE EXACTEMENT CE QU'ON REND. Les contrôles ne pilotent pas
// toujours des props directement (ceux de /test-chart construisaient des descripteurs de
// marques), d'où le `toProps` du schéma : c'est SON résultat qui part au rendu et au
// sérialiseur. La règle « les props à leur défaut sont omises » s'applique donc dans
// l'espace des props, en comparant à `toProps(défauts)`.

// Promesses de chargement mémorisées : `use()` exige une promesse STABLE entre les
// rendus, sinon chaque re-rendu (donc chaque frappe dans un contrôle) relancerait une
// suspension et remonterait le composant. La Map vit au niveau du module, pas du rendu.
const MODULE_PROMISES = new Map();

/**
 * Loads a playground schema once, returning the same promise on every call.
 *
 * @param {string} name - Playground name, e.g. `'chart'`.
 * @returns {Promise<Object>} The playground module namespace.
 */
const loadPlayground = (name) => {
    if (!MODULE_PROMISES.has(name)) MODULE_PROMISES.set(name, PLAYGROUND_MODULES[name]());
    return MODULE_PROMISES.get(name);
};

/**
 * Body of a playground, once its schema has resolved.
 *
 * Split out from `ComponentPlayground` so the hooks below sit under the Suspense
 * boundary: `use()` suspends, and state declared above it would be discarded.
 *
 * @param {Object} props - Component props.
 * @param {string} props.name - Playground name.
 * @returns {JSX.Element} Controls, live preview and generated code.
 */
const PlaygroundBody = ({ name }) => {
    const schema = use(loadPlayground(name));
    const { controls: schemaControls, scaffold, toProps, default: Render, hint, frame } = schema;
    const { locale, defaultLocale, labels } = useDocsLocale();

    // Valeurs par défaut TEXTUELLES déclarées `{ fr, en }` (un titre de démonstration) :
    // résolues dans la langue de la page AVANT d'entrer dans l'état et dans le code
    // généré, qui ne doivent contenir que des chaînes. Les libellés, eux, sont résolus par
    // le panneau de contrôles.
    const controls = Object.fromEntries(
        Object.entries(schemaControls).map(([key, control]) => [
            key,
            { ...control, default: localizeText(control.default, locale, defaultLocale) },
        ]),
    );

    const [values, setValues] = useState(() => defaultsOf(controls));

    // Dérivation contrôles → props. Un schéma dont les contrôles SONT les props (le cas
    // courant) n'a pas à déclarer de `toProps`.
    const derive = toProps ?? ((current) => current);
    const props = derive(values);
    const defaults = derive(defaultsOf(controls));

    const code = serializeJsx(scaffold, props, defaults);

    return (
        <section className="doc-playground" aria-label={interpolate(labels.playground.label, { component: scaffold.component })}>
            <PlaygroundControlPanel
                controls={controls}
                values={values}
                hint={hint}
                onChange={(key, value) => setValues((current) => ({ ...current, [key]: value }))} />

            <PreviewFrame label={interpolate(labels.playground.render, { component: scaffold.component })} style={frame}>
                {/* unwrapExpr : les valeurs marquées par expr() sortent verbatim dans le
                    code mais doivent arriver au composant sous leur forme réelle. */}
                <Render {...unwrapExpr(props)} />
            </PreviewFrame>

            <DocsCodeBlock
                code={code}
                lang="jsx"
                caption={labels.playground.generated}
                copyLabel={interpolate(labels.copy.component, { component: scaffold.component })} />
        </section>
    );
};

/**
 * Interactive playground of a component, driven by its `docs/playgrounds/` schema.
 *
 * @param {Object} props - Component props.
 * @param {string} props.name - Playground name, e.g. `'chart'`.
 * @returns {JSX.Element} The rendered playground, or an explicit message.
 */
const ComponentPlayground = ({ name }) => {
    const { labels } = useDocsLocale();

    if (!PLAYGROUND_MODULES[name]) {
        return (
            <DocsMissing
                name={name}
                kind={labels.missing.playground}
                available={Object.keys(PLAYGROUND_MODULES).sort()}
                hint={labels.missing.playgroundHint}
                labels={labels.missing} />
        );
    }

    return (
        <Suspense fallback={<p className="doc-playground__loading">{labels.playground.loading}</p>}>
            {/* key : changer de `name` doit repartir des défauts du NOUVEAU schéma, pas
                réutiliser l'état des contrôles de l'ancien. */}
            <PlaygroundBody key={name} name={name} />
        </Suspense>
    );
};

export default ComponentPlayground;
