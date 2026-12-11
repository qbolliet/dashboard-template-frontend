// Importation des modules
import { readFile } from 'node:fs/promises';
import { evaluate } from '@mdx-js/mdx';
import * as runtime from 'react/jsx-runtime';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import { resolveLocalized } from '@/utils/i18n/resolveLocalized';
import { resolveContentSource } from '../../utils/contentSource';
import { contentComponents } from './contentComponents';
import PageBody from '../PageBody/PageBody';
import PageHeader from '../PageHeader/PageHeader';
import './ContentPage.scss';

// =================================================================
// CONTENT PAGE — page de texte rédigé, écrite en Markdown ou en MDX
// =================================================================
// Méthodologie, sources, mentions légales, présentation du projet : tout ce qui est du
// TEXTE plutôt que des données. Le nœud du manifeste donne le titre et le chapeau
// (`name`, `description`, rendus par PageHeader comme sur toute page) ; le corps vient du
// fichier désigné par `source`, éventuellement un par langue.
//
// LE FICHIER EST COMPILÉ AU RENDU, côté serveur, par @mdx-js/mdx — et non importé comme
// un module. Le chemin vient du manifeste : un import devrait le connaître au moment du
// build de Turbopack, ce qu'aucune carte d'imports écrite à la main ne garantirait sans
// générateur. À l'export statique, « au rendu » veut dire « au build » : le HTML produit
// est figé, sans aucun JavaScript de compilation envoyé au navigateur.
//
// Le texte commence aux titres de niveau 2 (`##`) : le titre de niveau 1 est le `name`
// du nœud, déjà rendu par PageHeader. Un éventuel bloc `---` de frontmatter est ignoré
// (remark-frontmatter) : le titre et la description vivent dans le manifeste, pas ici.

/**
 * Page template for `content` nodes: prose written in a Markdown or MDX file.
 *
 * Async Server Component. Renders no `<main>`: the catch-all route already provides it.
 *
 * @param {Object} props - Component props.
 * @param {Object} props.node - Manifest node, with resolved absolute paths and a `source`
 *   still in its manifest form (a path, or a map of paths by locale).
 * @param {string} props.locale - Locale of the page.
 * @param {string} props.defaultLocale - Site's default locale, whose file stands in for a
 *   missing translation. Passed by the catch-all route.
 * @returns {Promise<JSX.Element>} The rendered content page.
 * @throws {Error} When the source file is missing or does not compile — `npm run
 *   validate:config` reports the first case before the build.
 */
const ContentPage = async ({ node, locale, defaultLocale }) => {
    // Une traduction absente se replie sur le fichier de la langue par défaut, comme tout
    // champ traduisible du manifeste.
    const source = resolveLocalized(node.source, locale, defaultLocale);
    const { file, format } = resolveContentSource(source);

    const text = await readFile(file, 'utf8');

    // `runtime` fournit jsx/jsxs/Fragment : le contenu est rendu en éléments React, sans
    // passer par une chaîne HTML injectée. Aucun `import` n'est résolu depuis le fichier
    // (pas de `baseUrl`) : les composants d'un .mdx viennent de contentComponents.jsx.
    const { default: Content } = await evaluate(text, {
        ...runtime,
        format,
        remarkPlugins: [remarkFrontmatter, remarkGfm],
    });

    return (
        <PageBody>
            <PageHeader name={node.name} description={node.description} />

            <section className="content-page__prose">
                <Content components={contentComponents(locale)} />
            </section>
        </PageBody>
    );
};

export default ContentPage;
