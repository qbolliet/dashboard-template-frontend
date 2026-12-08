// =================================================================
// FEATURE DOCS — chrome du site de documentation
// =================================================================
// Surface de développement du template : `npm run dev:docs` sert la documentation, et
// ajouter un composant se fait en écrivant sa page de doc, qui est aussi son banc
// d'essai. C'est ce qui garantit que la documentation ne se périme pas — elle casse en
// même temps que le code qu'elle décrit.
//
// Cette feature est la seule qui ne soit PAS distribuée par le registry : elle habille
// le site de documentation du template, elle n'a rien à faire dans le projet d'un
// tiers. Elle est exclue explicitement dans scripts/build-registry.js.
//
// Le contenu rédigé, lui, vit hors de src/ : docs/content/**.mdx, indexé au build par
// scripts/build-docs-index.js.

export { default as DocsShell } from './components/DocsShell/DocsShell';
export { default as DocsHeader } from './components/DocsHeader/DocsHeader';
export { default as DocsSidebar } from './components/DocsSidebar/DocsSidebar';
export { default as DocsBreadcrumb } from './components/DocsBreadcrumb/DocsBreadcrumb';
export { default as DocsToc } from './components/DocsToc/DocsToc';
export { default as DocsPagination } from './components/DocsPagination/DocsPagination';
export { default as DocsPage } from './components/DocsPage/DocsPage';
export { default as DocsLocaleSwitcher } from './components/DocsLocaleSwitcher/DocsLocaleSwitcher';

// ===== LANGUE =====
// Le chrome ne lit JAMAIS src/i18n/ : le layout [locale] lui passe la langue et les
// libellés du namespace `docs` par ce fournisseur.
export { default as DocsLocaleProvider, useDocsLocale } from './providers/DocsLocaleProvider';

// ===== PRIMITIVES MDX =====
// Catalogue fermé, injecté dans le MDX par
// src/mdx-components.jsx (dont l'en-tête tient la liste à jour).
export { default as Callout } from './components/Callout/Callout';
export { default as Steps } from './components/Steps/Steps';
export { default as Step } from './components/Steps/Step';
export { default as CardLinks } from './components/CardLinks/CardLinks';
export { default as CardLink } from './components/CardLinks/CardLink';

// ===== SURFACES DE DÉMONSTRATION =====
// Injectées dans le MDX par src/mdx-components.jsx : elles sont donc disponibles dans
// TOUTES les pages rédigées, sans import.
export { default as ComponentPlayground } from './components/ComponentPlayground/ComponentPlayground';
export { default as ComponentPreview } from './components/ComponentPreview/ComponentPreview';
export { default as ComponentPreviewSource } from './components/ComponentPreview/ComponentPreviewSource';
export { default as PreviewFrame } from './components/PreviewFrame/PreviewFrame';
export { default as DocsCodeBlock } from './components/DocsCodeBlock/DocsCodeBlock';

// ===== SURFACES DE LA SECTION « DESIGN SYSTEM » =====
// TokenCascade dessine la cascade, TokenPlayground la met en œuvre en direct. Les planches
// de components/foundations/ affichent les tokens globaux, lus dans
// docs/__tokens-global__.json (généré par scripts/build-tokens-doc.js).
export { default as TokenCascade } from './components/TokenCascade/TokenCascade';
export { default as TokenPlayground } from './components/TokenPlayground/TokenPlayground';
export { default as ColorRoles } from './components/foundations/ColorRoles';
export { default as ColorScale } from './components/foundations/ColorScale';
export { default as ThemeComparison } from './components/foundations/ThemeComparison';
export { default as FontFamilies } from './components/foundations/FontFamilies';
export { default as TypeScale } from './components/foundations/TypeScale';
export { default as FontWeights } from './components/foundations/FontWeights';
export { default as LineHeights } from './components/foundations/LineHeights';
export { default as TypeInContext } from './components/foundations/TypeInContext';
export { default as SpacingScale } from './components/foundations/SpacingScale';
export { default as RadiusScale } from './components/foundations/RadiusScale';
export { default as ShadowScale } from './components/foundations/ShadowScale';
export { default as TransitionScale } from './components/foundations/TransitionScale';
export { default as ZIndexScale } from './components/foundations/ZIndexScale';
export { default as TokenComposition } from './components/foundations/TokenComposition';
