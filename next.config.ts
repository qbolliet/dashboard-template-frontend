import type { NextConfig } from "next";
import createMDX from "@next/mdx";

// Drapeau UNIQUE de l'export statique, posé par les scripts d'export de package.json et
// par eux seuls. Absent en développement : `next dev` ne voit jamais ces réglages.
const isStaticExport = process.env.STATIC_EXPORT === "1";

// Sous-chemin de déploiement. GitHub Pages sert un dépôt de projet sous
// https://<compte>.github.io/<dépôt>/ : le basePath VAUT le nom du dépôt.
// Il est LU de l'environnement plutôt que calculé ici, parce que la même valeur doit
// être visible côté navigateur — d'où le préfixe NEXT_PUBLIC_, qui la fait inliner par
// SWC dans src/utils/url/withBasePath.js. Une seule source, deux consommateurs.
const basePath = isStaticExport
  ? (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "")
  : "";

// =================================================================
// SURFACES — la documentation OU le site, jamais les deux à la fois
// =================================================================
// Le dépôt template porte deux surfaces qui ont la même forme d'URL (`/`, `/fr/…`,
// `/en/…`) : la documentation (src/app/(docs)/) et le site piloté par le manifeste
// (src/app/(site)/). `SURFACE` choisit celle que Next sert : le SITE par défaut — c'est
// lui que sert `npm run dev`, comme dans un dépôt éjecté —, la documentation avec
// `SURFACE=docs`, que posent les scripts `dev:docs` et `build:docs`.
//
// LE MÉCANISME EST `pageExtensions`. Une surface ajoute son suffixe en TÊTE de liste :
// `page.site.jsx` n'est un fichier de route que si `site.jsx` y figure, et
// `page.docs.jsx` que si `docs.jsx` y figure (vérifié en `next dev` sous Turbopack et en
// `next build` avec `output: 'export'`). Les fichiers communs — src/app/layout.tsx,
// not-found.jsx… — gardent l'extension nue et servent aux deux surfaces.
//
// `distDir` diffère par surface : Next 16 pose un verrou (`<distDir>/lock`) qui refuse un
// second `next dev` sur le même dossier, et les deux serveurs de développement doivent
// pouvoir tourner ensemble. Les serveurs de Playwright (`PLAYWRIGHT=1`, posé par
// playwright.config.ts) ont les leurs, préfixés `.next-e2e` : la suite e2e tourne alors à
// côté des serveurs ouverts à la main, sans se disputer leur verrou. À l'export, `distDir` change
// de sens et désigne la DESTINATION de l'export (cf. `hasCustomExportOutput` dans
// next/dist/export/utils.js) : out/ pour la documentation (GitHub Pages), out-site/ pour
// le site. Les artefacts de build restent alors dans .next/ dans les deux cas.
//
// UN TSCONFIG PAR SURFACE, et ce n'est pas du confort : Next génère des types de routes
// (`<distDir>/types`, `<distDir>/dev/types`) et next-env.d.ts en importe un seul jeu, qui
// déclare des types GLOBAUX (`LayoutProps`…). Si le contrôle TypeScript d'une surface
// incluait les types générés de l'autre, ses validateurs échoueraient sur des routes
// inconnues (constaté). tsconfig.json sert le site (et l'éditeur), tsconfig.docs.json la
// documentation ; Next tient à jour la liste `include` du fichier désigné.
//
// Pas de 'mdx' dans pageExtensions : le contenu de la documentation vit dans
// docs/content/** et est importé par la route attrape-tout de src/app/(docs)/, jamais posé
// comme fichier de route.
const SURFACE = process.env.SURFACE ?? "site";

if (SURFACE !== "docs" && SURFACE !== "site") {
  throw new Error(`SURFACE vaut « ${SURFACE} » : valeurs admises « docs » et « site ».`);
}

const surfaceConfig = {
  pageExtensions: [`${SURFACE}.jsx`, "tsx", "ts", "jsx", "js"],
  distDir: isStaticExport
    ? (SURFACE === "docs" ? "out" : "out-site")
    : `${process.env.PLAYWRIGHT === "1" ? ".next-e2e" : ".next"}${SURFACE === "docs" ? "-docs" : ""}`,
  typescript: {
    tsconfigPath: SURFACE === "docs" ? "tsconfig.docs.json" : "tsconfig.json",
  },
};
// ================================================================= fin des SURFACES

const nextConfig: NextConfig = {
  // Active le React Compiler (stable depuis Next 16) : mémoïsation automatique
  // des composants/hooks à la compilation. Permet de supprimer les useMemo/
  // useCallback/React.memo manuels tout en préservant l'identité stable requise
  // (callback refs, handlers d'événements add/removeEventListener).
  reactCompiler: true,

  // Mises à jour de sécurité proposées automatiquement à l'agent de montée de version.
  experimental: {
    agentUpgrade: "security",
  },

  // Pastille de développement Next (« N » / « 1 Issue ») masquée pendant les tests e2e :
  // fixée en bas à gauche, elle recouvre la sidebar et entre dans les captures de
  // régression visuelle, avec un contenu qui varie d'une exécution à l'autre (nombre
  // d'« issues » de dev). `PLAYWRIGHT` est posé par le webServer de playwright.config.ts ;
  // le développement ordinaire garde la pastille.
  ...(process.env.PLAYWRIGHT === "1" && { devIndicators: false as const }),

  // Routes, répertoire de sortie et tsconfig de la surface servie (cf. SURFACES).
  ...surfaceConfig,

  ...(isStaticExport && {
    output: "export" as const,
    basePath,
    assetPrefix: basePath,
    // Pas d'optimiseur d'images sans serveur. ATTENTION : sous ce réglage, next/image
    // recopie le `src` TEL QUEL dans le HTML — il n'y ajoute pas le basePath, contrairement
    // à next/link (vérifié dans next/dist/shared/lib/get-img-props.js, `generateImgAttrs`).
    // D'où le passage de toutes les images locales par src/utils/url/withBasePath.js.
    images: { unoptimized: true },
    // Émet <route>/index.html plutôt que <route>.html : la seule forme que tout hôte
    // statique sert sans configuration. Divergence assumée avec le développement, où les
    // URL n'ont pas de barre oblique finale — <Link> normalise de lui-même.
    trailingSlash: true,
  }),
};

// Le greffon est donné sous forme SÉRIALISABLE (nom + options) et non par référence de
// fonction : sous Turbopack les options de loader traversent la frontière JS↔Rust, une
// fonction n'y survivrait pas.
//
// Deux greffons remark, les mêmes que ceux des pages `content` du site
// (src/page-templates/components/ContentPage/ContentPage.jsx) : un fichier Markdown se lit
// de la même façon d'une surface à l'autre.
//   • remark-frontmatter fait disparaître le bloc `---` du document rendu (sans lui, il
//     s'affiche à l'écran comme du texte). Il n'est PAS ce qui lit la métadonnée :
//     scripts/build-docs-index.js relit le texte brut des .mdx et construit l'index
//     indépendamment de cette chaîne de compilation.
//   • remark-gfm reconnaît les extensions GitHub du Markdown, d'abord les TABLEAUX : sans
//     lui, un tableau `| a | b |` est rendu comme un paragraphe de texte brut. Les
//     tableaux reçoivent ensuite la classe `api-table` (src/mdx-components.jsx).
// Un greffon rehype, donné par son chemin ABSOLU (le chargeur MDX ne résout pas un chemin
// relatif) : rehypeCodeCaption lit `title="…"` sur la clôture d'un bloc de code et en fait
// la légende du bloc (nom de fichier).
const withMDX = createMDX({
  options: {
    remarkPlugins: [["remark-frontmatter", ["yaml"]], "remark-gfm"],
    rehypePlugins: [`${process.cwd()}/src/utils/mdx/rehypeCodeCaption.mjs`],
  },
});

export default withMDX(nextConfig);
