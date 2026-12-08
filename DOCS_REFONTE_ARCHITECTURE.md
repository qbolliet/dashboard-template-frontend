# Refonte de la documentation — architecture de référence

Rédigé le 2026-12-05 sur la branche `qb-templatization` (HEAD `dced292`).
Prompts d'exécution : [DOCS_REFONTE_PROMPTS.md](./DOCS_REFONTE_PROMPTS.md).

Ce document fixe les décisions communes à toutes les sessions de la refonte. Une session
qui doute d'un choix relit ce document avant d'en inventer un autre. Si une décision
s'avère impossible à tenir, la session s'arrête et le signale, sans improviser une
variante.

**Légende des preuves** : **[E]** constaté en exécutant (navigateur ou commande) ;
**[L]** lu dans le code.

---

## 0. Décisions à valider avant de lancer les prompts

Ces choix ont été faits par défaut. Ils conditionnent les URL et l'arborescence : les
changer après le prompt 3 coûte cher.

| # | Décision | Alternative écartée |
|---|---|---|
| D1 | URL de la doc préfixées par la langue : `/fr/...` et `/en/...`. La racine `/` négocie la langue et redirige, comme `/demo` aujourd'hui. | Français sans préfixe à la racine, anglais sous `/en` : deux régimes de chemins à maintenir. |
| D2 | **Slugs identiques dans les deux langues, en anglais** (`/fr/components/stat-card`, `/en/components/stat-card`). Le sélecteur de langue n'a qu'à changer le préfixe. | Slugs traduits : chaque page devrait porter une clé d'appariement. |
| D3 | Les en-têtes de section ne sont plus des pages. Ils deviennent de simples libellés dans la sidebar et dans le fil d'Ariane. Les pages d'index actuelles sont supprimées. | Garder des pages d'index : elles répètent la liste de la sidebar. |
| D4 | **Deux surfaces, jamais servies ensemble** (§3.0). `npm run dev` sert le site piloté par le manifeste, à la racine (`/fr/…`), sans préfixe `/demo` — comme dans un dépôt éjecté. `npm run dev:docs` sert la documentation. Le lien « Démonstration » et le préfixe `/demo` disparaissent. `npm run eject` retire la surface documentation et repart d'un manifeste minimal ; le texte propre à un projet s'écrit dans le site, en pages de type `content` (révision après le prompt 2b : `dev` / `dev:site` inversés, `--keep-docs` retiré). | (a) Garder `/demo` sans lien : la doc ne serait plus seule à s'afficher. (b) Ranger le code du site hors de `src/app/` et le matérialiser à l'éjection : le routage du manifeste ne tournerait plus jamais en développement et pourrirait. |
| D5 | La sidebar garde un **rail vertical** et non des puces. Le rail est fin et neutre, et le segment de la page active prend la couleur primaire. Les titres de section adoptent le style du prototype (petites capitales, couleur tertiaire). | Puces du prototype : un point par ligne ajoute du bruit visuel et ne montre pas mieux la page active. |
| D6 | Pages de composant : la table des props (générée) reste, en dernière section « API ». | La supprimer : on perdrait la seule référence exhaustive et vérifiée des props. |
| D7 | Les sources des exemples de registry (`registry/examples/*.jsx`) ne sont pas traduites. Ce sont les fichiers que la CLI installe. La version anglaise traduit tout ce qui les entoure : titres, textes, libellés des playgrounds. | Dupliquer chaque exemple par langue. |
| D8 | Une page absente en anglais s'affiche en français, avec un bandeau « Not translated yet ». Le build ne casse pas pendant la refonte. La parité devient bloquante dans `verify` au dernier prompt. | Échec du build dès qu'une page manque : bloquerait toutes les sessions intermédiaires. |

---

## 1. Constat

1. **Tableaux cassés [E][L].** `next.config.ts` ne déclare que `remark-frontmatter`. Sans
   `remark-gfm`, les tableaux Markdown s'affichent comme du texte brut (`|---|`). Sur
   `/introduction/installation`, l'article contient 0 `<table>` et un paragraphe de pipes.
2. **Espace header → fil d'Ariane [E].** Le header finit à 64 px, le fil d'Ariane commence
   à 150 px (largeur 1036 px). La cause est `--docs-content-padding-y: var(--spacing-4xl)`
   appliqué en haut de `.docs-shell__main` (`src/features/docs/_tokens.scss`).
3. **Bouton de thème des cadres [E][L].**
   - `SunMoonIcon` déclare `<mask id="moon-mask">` en dur. La page `/features/header` en
     contient 5 exemplaires. `url(#moon-mask)` résout le **premier** masque du document :
     l'icône d'un cadre utilise donc le masque de l'icône du header, dont l'état suit le
     thème de `<html>`. Le croissant de lune n'apparaît pas quand le cadre et la page
     n'ont pas le même thème.
   - `SunMoonIcon.scss` sélectionne `[data-theme="dark"] .sun-and-moon`. Ce sélecteur
     d'ancêtre est vrai dès qu'**un** ancêtre est sombre : dans un cadre clair posé sur une
     page sombre, l'icône reste en lune.
   - Les playgrounds `header` contiennent un `<ThemeToggleButton>` qui appelle le
     `toggleTheme` global : il bascule tout le site.
   - `ThemeToggleButton.js` cible son bouton par `document.querySelector('.theme-toggle')` :
     il anime le premier bouton du document, pas celui qu'on a cliqué.
4. **Polices [L].** Geist est chargée par `src/app/layout.tsx` (paquet `geist`).
   `typography.scss`, distribué par l'item `tokens-global`, déclare `--font-sans` et
   `--font-mono`, hors couche. Installé dans un site tiers avec Tailwind, il **écrase la
   police du site hôte**. 18 fichiers SCSS de composants et de features utilisent
   `var(--font-mono)`. `DocsShell.scss:126` et `AboutPage.scss:29` lisent directement
   `--font-geist-mono`.
5. **Contenu [L].** Pages vides ou à l'état de coquille (`_À rédiger._`) : accueil,
   `introduction/index`, `introduction/pourquoi`, `composants/index` (en partie),
   `composants/stat-card`, `features/index`, `features/header`, `blocks/*` sauf
   `page-indicateur`, `fondations/accessibilite`. Plusieurs pages citent des lots internes
   (« P4.2 », « §5.2 », `TEMPLATIZATION_ARCHITECTURE.md`) qui n'ont rien à faire dans une
   documentation publique.
6. **Doc monolingue [L].** Le choix « doc en français » est documenté dans
   `src/app/layout.tsx` et `DocsHeader.jsx` (décision P5.4). Les libellés du chrome sont
   en dur.
7. **Infrastructure réutilisable [L].** `LocaleRedirect`, `LanguageSwitcher`,
   `negotiateLocale`, `resolveLocalized`, `getDictionary` et `check:i18n` existent déjà
   pour `/demo`. `LocaleRedirect` est câblé sur `DEMO_BASE_PATH`.
8. **Deux surfaces dans un seul arbre [L].** `src/app/(docs)/` sert la doc à la racine et
   `src/app/(site)/demo/` sert le site sous `/demo`. `DEMO_BASE_PATH` est lu par 14
   fichiers de `src/` et par `scripts/build-search-index.js`. Le script `localeInitScript`
   de `src/app/layout.tsx` existe surtout pour gérer ce préfixe. `scripts/eject.js`
   déplace des dossiers et réécrit des chaînes exactes pour remonter le site à la racine.
   Le job `eject` de `.github/workflows/verify.yml` vérifie cette opération sur une copie,
   dans les deux modes.

---

## 2. Arborescence cible du site

La sidebar affiche les sections dans cet ordre. Les libellés français font foi. Les
libellés anglais sont donnés entre parenthèses.

| Section (libellé) | Slug | Pages, dans l'ordre |
|---|---|---|
| — (hors section) | `/` | `index` : **Présentation** (Overview) |
| Introduction (Introduction) | `introduction` | `objective` : **Objectif** (Objective) · `installation` : **Installation** · `project-structure` : **Structure du projet** (Project structure) |
| Design system (Design system) | `design-system` | `overview` : **Vue d'ensemble** (Overview) · `colors` : **Couleurs & tokens** (Colors & tokens) · `typography` : **Typographie** (Typography) · `spacing` : **Espacements & ombres** (Spacing & shadows) · `customization` : **Personnaliser le thème** (Customizing the theme) · `accessibility` : **Accessibilité** (Accessibility) |
| Composants (Components) | `components` | voir §8.3 |
| Features (Features) | `features` | voir §8.3 |
| Pages (Pages) | `pages` | `home` : **Page d'accueil** (Home page) · `summary` : **Page de synthèse** (Summary page) · `section` : **Page d'accueil de section** (Section landing page) · `detail` : **Page de détail** (Detail page) |
| Tutoriels (Tutorials) | `tutorials` | `start-from-template` : **Créer son dashboard à partir du template** · `pages-from-json` : **Ajouter des pages depuis le manifeste JSON** · `graphql-api` : **Connecter le dashboard à son API GraphQL** · `internationalization` : **Traduire l'interface et ajouter une langue** · `search-bar` : **Configurer la barre de recherche** |

« Présentation » s'affiche en tête de sidebar, hors section. Les boutons
précédent/suivant suivent l'ordre de la sidebar, d'une section à l'autre, et restent en
bas de chaque page.

### 2.1 Correspondance des anciens chemins

À utiliser pour réécrire les liens internes (MDX, README, CONTRIBUTING, CLAUDE.md,
DESIGN_SYSTEM.md, `scripts/eject.js`, e2e). Aucune redirection n'est servie : l'export
statique ne le permet pas.

| Ancien | Nouveau (sans préfixe de langue) |
|---|---|
| `/` | `/` |
| `/introduction`, `/fondations`, `/composants`, `/features`, `/blocks`, `/guides` | supprimés (D3) |
| `/introduction/pourquoi` | `/introduction/objective` |
| `/introduction/installation` | `/introduction/installation` |
| `/introduction/structure-du-projet` | `/introduction/project-structure` |
| `/fondations/design-system` | `/design-system/overview` |
| `/fondations/tokens` | supprimé → `/design-system/colors` |
| `/fondations/theming` | `/design-system/customization` |
| `/fondations/theme-sombre` | fusionné dans `/design-system/overview` et `/design-system/customization` |
| `/fondations/accessibilite` | `/design-system/accessibility` |
| `/composants/stat-card`, `/composants/tabs` | `/components/stat-card`, `/components/tabs` |
| `/composants/language-switcher` | `/features/language-switcher` |
| `/features/filter` | `/features/criterion-menu`, `/features/multi-criterion-menu`, et `/components/{select-menu,type-aware-input,constraint-field,tooltip}` |
| `/features/{chart,table,globe,header}` | inchangés |
| `/blocks/page-indicateur` | `/pages/detail` |
| `/blocks/page-entite`, `/blocks/filtre-chart-table` | supprimés |
| `/guides/partir-du-template` | `/tutorials/start-from-template` |
| `/guides/pages-depuis-json` | `/tutorials/pages-from-json` |
| `/guides/api-graphql` | `/tutorials/graphql-api` |
| `/guides/internationalisation` | `/tutorials/internationalization` |
| `/guides/barre-de-recherche` | `/tutorials/search-bar` |

---

## 3. Contenu, routage et langues

### 3.0 Deux surfaces, un seul dépôt (D4)

Le dépôt contient deux surfaces qui ont la même forme d'URL (`/`, `/fr/…`, `/en/…`). Une
variable d'environnement choisit celle que Next sert : **une seule à la fois**.

| Surface | Fichiers de route | Commandes | Sortie |
|---|---|---|---|
| Site | `src/app/(site)/**/page.site.jsx`, `layout.site.jsx`… | `npm run dev` (port 3000), `npm run build:site` | `.next/`, `out-site/` |
| Documentation | `src/app/(docs)/**/page.docs.jsx`, `layout.docs.jsx`… | `npm run dev:docs` (port 3001), `npm run build:docs` | `.next-docs/`, `out/` (GitHub Pages) |
| Commun | `src/app/layout.tsx`, `not-found.jsx`, `globals.scss`, `providers.jsx` | — | — |

**Mécanisme : `pageExtensions`.** `next.config.ts` lit `SURFACE` (`site` par défaut).
Il déclare `pageExtensions: ['docs.jsx', 'tsx', 'ts', 'jsx', 'js']` pour la doc, et
`['site.jsx', 'tsx', 'ts', 'jsx', 'js']` pour le site. Un fichier `page.site.jsx` n'est donc
pas une route en surface doc, et inversement. Les fichiers communs gardent l'extension
nue et servent aux deux surfaces. `distDir` diffère par surface, pour que les deux
serveurs de développement tournent en même temps.

**Point à valider en premier (prompt 2b).** La doc de Next 16 ne décrit les extensions à
plusieurs points (`page.page.tsx`) que pour le Pages Router. La session vérifie d'abord, sur
une route jetable, que l'App Router et Turbopack résolvent `page.site.jsx` et
`layout.site.jsx`, en `dev` comme en `build` avec `output: 'export'`. Si ce n'est pas le
cas, elle applique le repli ci-dessous et le signale.

**Repli : la doc devient un projet Next à part.** `docs/` reçoit son propre `app/`, son
propre `next.config.ts` (avec `turbopack.root` sur la racine du dépôt) et ses alias vers
`../src`. `npm run dev` lance `next dev docs`, et `npm run dev:site` lance `next dev`. Le
site garde alors des fichiers de route aux noms standard.

**Conséquences, communes aux deux mécanismes :**

- `DEMO_BASE_PATH` disparaît. Le site est servi à la racine dans le dépôt template comme
  après éjection. Les liens du manifeste, l'index de recherche, `homeConfig.js`,
  `resolveNavigationTree` et `localePath` n'ont plus de préfixe à gérer.
- Le premier segment d'URL est la langue dans les deux surfaces. Le script
  `localeInitScript` de `src/app/layout.tsx` se simplifie d'autant.
- `npm run eject` devient court :
  - **un seul mode** : il supprime la surface doc (routes `*.docs.jsx`, `docs/`,
    `src/features/docs/`, générateurs propres à la doc, workflow `docs.yml`). Il renomme
    `*.site.jsx` en `*.jsx` et retire `SURFACE` de la config. Il remplace
    `config/site.config.json` par un **manifeste minimal** (une page d'accueil et une page
    « À propos », bilingues, la seconde étant une page `content` en Markdown), pour
    repartir d'un site vierge. Les features, composants, gabarits de page, fixtures et
    le transport `mock` restent : le site tourne sans API. L'ancien `--keep-docs` est
    retiré : il gardait une doc de bibliothèque de composants (registry, props,
    playgrounds), rarement ce qu'un site veut publier.
- Tests e2e : Playwright déclare deux projets, chacun avec son `webServer` (doc sur le
  port 3100, site sur le port 3101). Les specs de navigation, d'i18n du site et de
  `LanguageSwitcher` visent le projet site.
- CI (`verify.yml`) : build des deux surfaces. Le job `eject` reste et vérifie
  l'éjection sur une copie.

### 3.1 Arborescence des fichiers

```
docs/content/
├── fr/
│   ├── index.mdx                      → /fr
│   ├── introduction/
│   │   ├── _meta.json                 { "title": "Introduction", "order": 1 }
│   │   ├── objective.mdx
│   │   └── …
│   ├── design-system/ …
│   ├── components/ …
│   ├── features/ …
│   ├── pages/ …
│   └── tutorials/ …
└── en/                                 même arborescence, mêmes noms de fichiers
```

- `_meta.json` porte le libellé et l'ordre de la section, dans la langue du dossier. Un
  `index.mdx` dans un dossier de section est une erreur de build.
- Frontmatter d'une page :

  ```yaml
  ---
  title: StatCard
  description: Affiche un indicateur chiffré et son évolution.   # une phrase, avec un verbe
  order: 1
  registryItem: stat-card        # pages Composants et Features uniquement
  layout: wide                   # facultatif : masque le sommaire (pages de la section Pages)
  ---
  ```

- **Le corps MDX ne contient pas de `# Titre`.** Le titre et la description sont rendus
  par le chrome (§5.4), depuis le frontmatter. C'est ce qui garantit que toutes les pages
  commencent de la même façon.

### 3.2 Routes

```
src/app/(docs)/
├── page.docs.jsx                     /  → négocie la langue et redirige (LocaleRedirect)
└── [locale]/
    ├── layout.docs.jsx               DocsShell, police JetBrains Mono, dictionnaire `docs`
    └── [[...slug]]/page.docs.jsx     rendu MDX
```

Les noms de fichier suivent §3.0 (suffixe `.docs.jsx`, ou noms standard dans `docs/app/`
si le repli a été appliqué au prompt 2b).

- `generateStaticParams` énumère `{ locale, slug }` pour toutes les langues de
  `site.config.json`. `dynamicParams = false`.
- `LocaleRedirect` est le même composant pour les deux surfaces. Il garde sa
  mémorisation du choix de langue.
- Le script `localeInitScript` de `src/app/layout.tsx` lit la langue dans le premier
  segment d'URL, quelle que soit la surface (§3.0).

### 3.3 Index généré

`scripts/build-docs-index.js` balaye `docs/content/<langue>/` et émet :

- `DOCS_SECTIONS[locale]`, `DOCS_PAGES[locale][path]` et `DOCS_PATHS`
  (`{ locale, path }`) dans `docs/__docs__.js`, toujours sans import de MDX ;
- `DOCS_MODULES[locale][path]` dans `docs/__docs-pages__.js`, avec des `import()` à
  chemin littéral.

Règles :

- **Repli (D8).** Une page présente en français et absente en anglais reçoit, en anglais,
  le chargeur du fichier français et `fallback: true`. La page affiche alors un `<Callout>`
  dans la langue demandée et porte `lang="fr"` sur l'`<article>`. Sans `--strict`, le
  script liste les pages manquantes en avertissement. Avec `--strict`, il échoue.
- **Liens internes vérifiés.** Le script relève chaque lien interne des MDX
  (`](/…)` et `href="/…"`). Chaque lien doit désigner une page existante, et l'ancre
  `#…` un titre existant de cette page. En mode `--strict`, un lien mort fait échouer le
  script. Ce contrôle protège les sessions suivantes des liens cassés par un renommage.
- **Liens sans préfixe de langue.** Les auteurs écrivent `/components/stat-card`. Le
  composant `a` des MDX ajoute `/<locale>`. La route passe donc à `<Content>` des
  `components` liés à la langue courante (`mdxComponentsFor(locale)`).
- Le fil d'Ariane devient « Documentation / Section / Page ». La section est un libellé,
  pas un lien.

### 3.4 Libellés du chrome

- Tous les textes du chrome (lien d'évitement, aria-label de la sidebar, « Sur cette
  page », « Précédent » / « Suivant », « Copier », « Code », « Aperçu », messages de
  `DocsMissing`, bandeau de repli, libellés du `PreviewFrame`) vivent dans
  `src/i18n/dictionaries/{fr,en}.js`, sous un namespace `docs`.
- Le layout `[locale]` charge le dictionnaire avec `getDictionary(locale)` et transmet les
  libellés en props, ou par un contexte client `DocsLocaleProvider`
  (`src/features/docs/providers/`) qui expose `{ locale, labels }`. Aucun composant de
  `src/features/docs/` n'importe `src/i18n/`, conformément à `CLAUDE.md`.
- Les libellés des playgrounds (`docs/playgrounds/*.jsx`) acceptent une chaîne ou un objet
  `{ fr, en }`, résolu par `resolveLocalized`. Il en va de même pour `hint` et les valeurs
  par défaut textuelles (titre de démonstration, etc.).
- `npm run check:i18n -- --strict` couvre le namespace `docs`.

### 3.5 Sélecteur de langue

`DocsLocaleSwitcher` (`src/features/docs/components/`) enveloppe
`<LanguageSwitcher>` de `src/features/i18n`. Il remplace le préfixe de langue du chemin
courant et conserve le slug et l'ancre. Il se place dans le header, entre la navigation
et le bouton de thème.

---

## 4. Polices

### 4.1 Règles

| Où | Police | Comment |
|---|---|---|
| Application du template (`src/app/`) | **Inter**, par défaut | `next/font/local` dans `src/app/layout.tsx`, variable `--font-inter` posée sur `<html>`. `src/app/globals.scss` (non distribué) déclare `--font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif, …`. Le preflight Tailwind l'applique à `html`. |
| Composants, features, page-templates | **Aucune police nommée** | Ils héritent de la police du site. Seuls les contrôles de formulaire, qui n'héritent pas par défaut, déclarent `font-family: inherit` (ou `font: inherit`). |
| Chiffres dans les composants | Police héritée | `font-variant-numeric: tabular-nums` remplace tous les `var(--font-mono)`. Les colonnes et valeurs restent alignées sans police à chasse fixe. |
| Documentation (`src/features/docs/`, chrome et blocs de code) | **Inter** + **JetBrains Mono** | JetBrains Mono est chargée par `src/app/(docs)/[locale]/layout.jsx` seulement (`--font-jetbrains-mono`, posée sur la racine de `DocsShell`). Token `--docs-font-mono` dans `src/features/docs/_tokens.scss`. Usage : blocs de code, `code` en ligne, valeurs de tokens, métadonnées techniques. |

- `typography.scss` (item `tokens-global`) **ne déclare plus ni `--font-sans` ni
  `--font-mono`**. Installé dans un site tiers, il ne touche plus à sa police.
- Paquets : `@fontsource-variable/inter` et `@fontsource-variable/jetbrains-mono`, servis
  localement par `next/font/local` (même logique hors ligne que le paquet `geist`). Si
  Turbopack refuse un chemin dans `node_modules`, copier les `.woff2` et la licence OFL
  dans `src/app/fonts/<famille>/`, à l'image de `src/app/fonts/selawik/`. Le paquet `geist`
  est désinstallé.
- Le texte mesuré ou dessiné en JavaScript (canvas, `measureText`, three.js) lit la police
  calculée de l'élément (`getComputedStyle(el).font`). Aucune chaîne `'12px Geist'` en dur.

### 4.2 Garde-fou

`scripts/check-fonts.js`, câblé dans `verify`, échoue si un fichier de `src/components/`,
`src/features/` (hors `src/features/docs/`), `src/page-templates/`, `src/hooks/`,
`src/utils/` ou `src/styles/` :

- déclare un `font-family` autre que `inherit` ;
- référence `--font-mono`, `--font-sans`, `--font-geist-*`, `--font-inter`,
  `--font-jetbrains-mono` ou un nom de famille (Inter, Geist, JetBrains…) ;
- contient une chaîne de police en dur côté JavaScript.

---

## 5. Thème clair / sombre

### 5.1 Deux portées

| Bouton | Portée |
|---|---|
| Bouton du header de la doc | Toute la page : `data-theme` sur `<html>`, persistance dans `localStorage`. Inchangé. |
| Bouton en haut à droite d'un cadre d'aperçu | Ce cadre seulement. |
| Tout bouton de thème **rendu à l'intérieur** d'un cadre (header en playground…) | Ce cadre seulement. |

### 5.2 Mécanisme

- `ThemeProvider.js` exporte son contexte. Un nouveau `ThemeScope`
  (`src/features/theme/providers/ThemeScope.js`, client) fournit ce même contexte avec une
  valeur locale : `{ theme, toggleTheme, setTheme }`. Il ne persiste rien et ne touche ni
  à `<html>` ni à `<body>`.
- `PreviewFrame` enveloppe son contenu dans `ThemeScope`. Tout descendant qui appelle
  `useTheme()` (bouton de thème, globe, graphiques qui relisent les tokens) voit donc le
  thème du cadre. Le cadre suit le thème du site tant que l'utilisateur n'a pas cliqué
  sur son propre bouton, comme aujourd'hui.
- `ThemeToggleButton` cible son propre bouton par une ref, plus par
  `document.querySelector`.

### 5.3 Icône soleil / lune

- L'identifiant du masque devient unique par instance (`useId()`).
- L'état de l'icône suit le `data-theme` **le plus proche**, sans JavaScript et dès le
  premier paint. Le moyen recommandé est une propriété personnalisée héritée, par exemple
  `--sun-moon-progress`, qui vaut 0 sur `:root, [data-theme]` et 1 sur
  `[data-theme="dark"]`. Les transformations, l'opacité, la position du masque et les
  délais de transition se calculent depuis cette valeur avec `calc()`. L'héritage
  garantit que l'ancêtre le plus proche l'emporte.
- **Règle générale** (à faire respecter partout) : pas de sélecteur
  `[data-theme="dark"] .descendant { propriété: … }`. On redéclare des tokens sur
  l'élément `[data-theme]` lui-même. Sinon, un cadre clair dans une page sombre rend un
  composant à moitié sombre.

---

## 6. Chrome de la documentation

### 6.1 Mise en page (inspirée de `design-system/project/ds`)

Valeurs cibles, exprimées avec les tokens existants. Une valeur sans token équivalent
devient un token `--docs-*` dérivé par `calc()` (règle de `CLAUDE.md` : peu de variables).

| Élément | Cible |
|---|---|
| Colonne de contenu | `max-width` ≈ 920 px (≈ 57.5rem). Paragraphes limités à ≈ 68ch. |
| Haut de page | Fil d'Ariane à `--spacing-lg` / `--spacing-xl` sous le header, au lieu de `--spacing-4xl`. Le padding bas reste généreux. |
| Titre (h1) | `--font-size-4xl`, graisse 600, `letter-spacing: -0.022em`, interligne 1.1. |
| Description (lede) | `--font-size-base` ou `lg`, couleur secondaire, `--line-height-relaxed`, ≈ 58ch, marge basse `--spacing-5xl`. |
| h2 | `--font-size-xl`, graisse 600, `letter-spacing: -0.01em`, **sans bordure basse**, marge haute `--spacing-6xl`. |
| h3 | `--font-size-lg`, graisse 600. Pas de h4. |
| Blocs (cartes, cadres, grilles) | Bordure `--color-border`, rayon `--border-radius-lg`, fond `--color-surface`, ombre `--shadow-sm` au plus. |
| Libellé de bloc (« Comportements », « Usages ») | Optionnel. Style `ds-section-label` : 11 px ≈ `--font-size-xs`, majuscules, `letter-spacing: 0.08em`, couleur tertiaire. |
| Sommaire (droite) | Conservé. Masqué par `layout: wide`. |
| Pagination | Conservée en bas de chaque page. |

### 6.2 Header

Logo, titre, badge `docs`, puis à droite : `DocsLocaleSwitcher` et `ThemeToggleButton`.
Le lien « Démonstration » est retiré (D4).

### 6.3 Sidebar (D5)

- « Présentation » en tête, hors section.
- Titres de section : libellés non cliquables, style `sidebar-section-title` du prototype.
- Liste : rail vertical de `--docs-marker-width`. La page active colore son segment de rail
  en primaire et passe en graisse 500.
- Sous le point de rupture `medium`, le comportement actuel (barre horizontale) est
  conservé. Il affiche les pages de la section courante, puisque les sections ne sont plus
  des liens.

### 6.4 Blocs de code

Style du `.snippet` de `design-system/project/ds/tables.html` :

- `--docs-font-mono` (JetBrains Mono), 12 px ≈ `--font-size-xs`, interligne 1.65 ;
- fond `--color-gray-900` en clair, `--color-gray-200` en sombre, texte inversé ;
- coloration (classes `hl-*` de `src/utils/highlight/`) : mots-clés `hsl(212 100% 73%)`,
  chaînes `hsl(138 76% 65%)`, commentaires `hsl(218 11% 55%)`, nombres
  `hsl(38 92% 65%)`, ponctuation `hsl(218 11% 70%)`. Ces valeurs deviennent des tokens
  `--docs-code-*` dans `src/features/docs/_colors.scss`, avec leurs variantes sombres ;
- bouton de copie en haut à droite, légende (nom de fichier) optionnelle.

---

## 7. Primitives MDX — catalogue fermé

Une page MDX n'utilise **que** du Markdown (titres, paragraphes, listes, tableaux, code,
liens) et les composants ci-dessous. Pas de HTML brut, pas d'attribut `style`, pas de
classe ad hoc. Un besoin hors catalogue s'ajoute au catalogue (composant dans
`src/features/docs/components/`, enregistrement dans `src/mdx-components.jsx`, ligne dans
ce tableau), jamais dans une page.

| Primitive | Rôle | Créée par |
|---|---|---|
| `<Callout tone="info\|tip\|warning">` | Mise en garde, astuce, note. Une ou deux phrases. | P4 |
| `<Steps>` + `<Step title="…">` | Procédure numérotée. | P4 |
| `<CardLinks>` + `<CardLink href title>` | Grille de liens vers d'autres pages (accueil, vue d'ensemble). | P4 |
| `<Behaviors>` + `<Behavior icon="…" title="…">` | Grille de cartes « comportements clés », modèle `.feat-grid` de `tables.html`. `icon` = nom d'une icône de `src/components/icons`. | P5 |
| `<ComponentPlayground name="…">` | Contrôles, rendu en direct, code généré (§8.1). | existant, refondu en P5 |
| `<UseCase title="…" example="…">texte</UseCase>` | Paramétrage saillant : texte court, aperçu, code de l'exemple de registry. | P5 |
| `<ComponentPreview name="…">`, `<ComponentPreviewSource name="…">` | Exemple figé (onglets Aperçu / Code) ou code seul. | existant |
| `<PropsTable name="…">` | Table des props générée. | existant |
| `<IconGallery>` | Grille de toutes les icônes de `src/components/icons`, import copiable au clic, couleur héritée au choix. | P7 |
| `<TokenCascade>`, `<TokenPlayground …>` | Démonstrations de la cascade et de la surcharge de tokens. | existant |
| `<FontFamilies>`, `<TypeScale>`, `<FontWeights>`, `<LineHeights>`, `<TypeInContext>`, `<ColorRoles>`, `<ColorScale>`, `<ThemeComparison>`, `<SpacingScale>`, `<RadiusScale>`, `<ShadowScale>`, `<TransitionScale>`, `<ZIndexScale>`, `<TokenComposition>` | Planches du design system (§9), dans `src/features/docs/components/foundations/`. | P10 |
| `<PagePreview example="…">` | Aperçu pleine largeur d'une page complète, avec code (§10). | P12 |

`<TokenReference>` et la page « Tokens » disparaissent (P10).

---

## 8. Pages Composants et Features

### 8.1 Gabarit unique

Toutes les pages de ces deux sections suivent exactement cette structure. La section
« Comportements » et la section « Usages » peuvent être absentes si elles n'apportent rien,
mais leur ordre ne change jamais.

| # | Bloc | Contenu |
|---|---|---|
| 1 | En-tête (rendu par le chrome) | `title`, puis `description` : à quoi sert le composant, en une ou deux phrases. Ligne d'installation : `npx shadcn@latest add <URL>/r/<registryItem>.json`, copiable. |
| 2 | `## Aperçu` (`## Preview`) | `<ComponentPlayground>` : **barre de contrôles en haut** (style tweaks du prototype : interrupteurs, contrôles segmentés, sélecteurs, champs numériques), **puis le rendu** dans un `PreviewFrame`, **puis le code généré**, copiable, en JetBrains Mono. Les contrôles pilotent les props du rendu. |
| 3 | `## Comportements` (`## Key behaviors`) | `<Behaviors>` : 2 à 8 cartes. Chaque carte = un titre court + une ou deux phrases. Modèle : section « Comportements » de `design-system/project/ds/tables.html`. |
| 4 | `## Usages` (`## Common uses`) | Un `<UseCase>` par paramétrage saillant. Chaque `<UseCase>` relie un réglage à un usage concret (« Afficher une évolution sur un an »). Ils s'appuient sur les exemples de `registry/examples/`. |
| 5 | `## API` | `<PropsTable name="…">`, plus un court paragraphe sur les données attendues si le composant consomme l'API. |

Ce que la page **ne contient pas** : l'historique de conception, les lots internes, la
justification des choix d'implémentation. Ces informations vont dans les commentaires du
code.

### 8.2 Playground

- Le schéma `docs/playgrounds/<nom>.jsx` reste la source unique des contrôles, du rendu et
  du code généré (`controls`, `scaffold`, `toProps`, `hint`, `frame`).
- Types de contrôle : `boolean` (interrupteur), `select` (contrôle segmenté si ≤ 4
  options, liste sinon), `number` (champ + curseur si `min`/`max`), `text`. Le panneau les
  dispose en une barre horizontale qui passe à la ligne.
- Les contrôles reprennent l'esprit des « tweaks » du prototype (`design-system/project/
  tweaks-panel.jsx`), mais intégrés au-dessus du cadre et non en panneau flottant.

### 8.4 Acquis de l'ancienne page « Composants »

L'index de section `composants/index.mdx` a été supprimé au prompt 3 (D3). Ses idées
utiles sont conservées ici : le gabarit `docs/content/_TEMPLATE.component.mdx` (prompt 5)
les reprend en commentaire, et les pages Composants et Features peuvent s'en servir pour
présenter leurs surfaces. Texte d'origine, à condenser selon §11.

**Playground et exemples ne répondent pas à la même question.**

- Le **playground** répond à « que fait ce composant si je change ce paramètre ? ». Ses
  contrôles pilotent les props, le rendu se met à jour en direct, et le code affiché est
  **généré depuis l'état courant des contrôles** : il se colle tel quel dans un fichier
  vierge.
- Les **exemples** répondent à « à quoi ressemble l'usage canonique ? ». Ils sont figés, et
  leur code est le fichier réel de `registry/examples/`, celui que la CLI installe.
- Un playground par composant, autant d'exemples que de cas d'usage. Quand la prose suffit
  à expliquer le contexte, seul le code est montré : `<ComponentPreviewSource name="tabs-basic" />`.

**Le cadre d'aperçu bascule tout seul.** Le bouton en coin de chaque aperçu change le thème
de ce cadre uniquement, en posant `data-theme` sur son propre conteneur plutôt que sur le
document. C'est la démonstration que les tokens sont des propriétés personnalisées CSS,
donc héritées, donc surchargeables sur un sous-arbre : deux apparences du même composant
coexistent sur une page, sans variante de code, sans prop supplémentaire, sans rebuild.

**La table des props n'est pas écrite.** Elle est lue dans le code au build, en croisant la
signature déstructurée du composant avec ses `@param` (`<PropsTable name="AccessibleIcon" />`).
C'est une garantie, pas une commodité : la dérive est impossible dans un sens (une prop
ajoutée apparaît sans que personne y pense) et détectée dans l'autre
(`scripts/build-props-doc.js` fait échouer `npm run verify` si une docstring décrit une prop
qui n'existe plus ou annonce un défaut que le code contredit).

| Colonne | Source |
|---|---|
| Prop, et son ordre | les clés déstructurées de la signature |
| Requis | l'absence de valeur par défaut **et** de crochets `[…]` dans la docstring |
| Défaut | la valeur de la déstructuration |
| Type et description | la balise `@param` correspondante |

L'ordre des lignes est celui de la signature, pas l'alphabet : c'est l'ordre dans lequel
l'auteur a pensé le composant, et les props obligatoires y viennent d'elles-mêmes en tête.
Une prop sans description est affichée quand même, marquée comme telle : la masquer
laisserait croire que le composant ne la prend pas.

**Installer un composant** : la section était restée « À rédiger ». La ligne
d'installation de l'en-tête (§8.1, bloc 1) la remplace.

### 8.3 Inventaire

Règle : chaque item de registry de type `registry:ui` ou `registry:block` **qui rend
quelque chose** a une page, ou est rattaché à une page (colonne « Couvre »). Les items de
tokens (`*-tokens`, `tokens-global`), de hooks, d'utilitaires et de barils n'ont pas de
page. Les exemples (`meta.example`) alimentent les `<UseCase>`.

**Composants** (`/components/…`)

| Page | Slug | Couvre (items) | Playground |
|---|---|---|---|
| StatCard | `stat-card` | `stat-card`, `card-grid` | existant |
| Tabs | `tabs` | `tabs` | existant |
| SelectMenu | `select-menu` | `select-menu` | existant |
| TypeAwareInput | `type-aware-input` | `type-aware-input`, `calendar-month` | existant |
| ConstraintField | `constraint-field` | `constraint-field` | existant |
| Tooltip | `tooltip` | `tooltip`, `data-tooltip` | existant |
| Badge | `badge` | `badge` | à créer |
| Cartes de lien | `link-cards` | `link-card`, `link-cards-section`, `large-button` | à créer |
| Hero | `hero` | `hero` | à créer |
| Barre d'outils | `toolbar` | `hover-toolbar`, `toolbar-button`, `toolbar-tools` | à créer |
| Légendes | `legends` | `channel-legend`, `size-legend`, `legend-glyph` | à créer |
| Icônes | `icons` | `icons` | galerie (pas de playground : grille d'icônes copiables) |
| Primitives d'accessibilité | `accessibility-primitives` | `skip-link`, `visually-hidden`, `accessible-icon` | à créer (léger) |

**Features** (`/features/…`)

| Page | Slug | Couvre (items) | Playground |
|---|---|---|---|
| Chart | `chart` | `chart` | existant |
| Table | `table` | `table` | existant |
| CriterionMenu | `criterion-menu` | `filter` (partie critère simple) | existant |
| MultiCriterionMenu | `multi-criterion-menu` | `filter` (partie combinaison) | existant |
| Globe | `globe` | `globe` | existant |
| Header | `header` | `header` | existant |
| LanguageSwitcher | `language-switcher` | `language-switcher` | existant |
| Bouton de thème | `theme-toggle` | `theme` | à créer |
| Footer | `footer` | `footer` | à créer |

L'item `pages` est couvert par la section Pages (§10). La session qui crée une page
vérifie l'inventaire dans `registry/registry.json` et signale tout item oublié.

---

## 9. Section Design system

### 9.1 Pages

| Page | Contenu | Modèle |
|---|---|---|
| Vue d'ensemble | Ce qu'est le design system. La cascade en quatre niveaux (`<TokenCascade>`). Le thème clair/sombre : `data-theme`, script anti-flash, portée locale. Un paragraphe qui dit qu'on peut tout personnaliser, avec un lien vers « Personnaliser le thème ». `<CardLinks>` vers les trois planches. | `fondations/design-system.mdx` et `theme-sombre.mdx`, condensés |
| Couleurs & tokens | Tokens sémantiques (rôles), échelle neutre, échelle primaire, couleurs de statut, comparaison clair/sombre, règles d'utilisation. | `design-system/project/ds/foundations.html` |
| Typographie | Police (Inter par défaut, héritée par les composants, §4), échelle des tailles, graisses, interlignes, exemple en contexte. JetBrains Mono n'apparaît que comme police du code de la doc. | `design-system/project/ds/typography.html` |
| Espacements & ombres | Échelle d'espacement, rayons, ombres, transitions, z-index, composition. | `design-system/project/ds/spacing.html` |
| Personnaliser le thème | Niveaux A à D, `<TokenPlayground>`, échappatoires JavaScript, écrire un composant qui bascule seul. | `fondations/theming.mdx` et la partie technique de `theme-sombre.mdx` |
| Accessibilité | Conventions ARIA, focus, clavier, contrastes, mouvement réduit. | `fondations/accessibilite.mdx`, complété depuis le code (`src/hooks/accessibility/`, `src/utils/accessibility/`) |

### 9.2 Valeurs exposées

- **Seules les valeurs du site actuel sont montrées**, jamais celles du prototype
  (`design-system/project/styles/tokens.css` ne sert que de modèle de mise en page).
- On reste au niveau des tokens **globaux** : `src/styles/globals/primitives/`,
  `src/styles/globals/tokens/`, `src/styles/globals/typography.scss`. Aucun token de
  feature ni de composant.
- Les valeurs ne sont **pas recopiées** dans les pages. `scripts/build-tokens-doc.js`
  émet `docs/__tokens-global__.json` (commité), restreint aux trois sources ci-dessus, avec
  les valeurs claire et sombre. `public/tokens.json`, qui ne servait qu'à `<TokenReference>`,
  n'est plus produit. Les planches (Server
  Components) l'importent. Les échantillons de couleur affichent `hsl(var(--token))`, ce
  qui les rend justes dans un cadre au thème local.
- Les textes d'usage (« Corps de texte par défaut », « Légendes, badges ») sont des
  libellés éditoriaux. Ils vivent dans la page MDX ou dans un fichier de libellés par
  langue, pas dans le JSON généré.

---

## 10. Section Pages

Quatre pages, une par gabarit. Chacune : description, `<PagePreview>` pleine largeur
(`layout: wide`), puis code copiable, puis `<Behaviors>` pour la composition (« un seul
filtre pour tout », « le schéma décide du tracé »…), puis une section « Adapter ».

| Page | Contenu de l'aperçu | Source |
|---|---|---|
| Page d'accueil | La page d'accueil du site de démonstration (`npm run dev`, `/fr`) : hero, sections de cartes de lien. | `HomePage` (`src/page-templates/components/HomePage/`) |
| Page de synthèse | Rangée de `StatCard` + `Table`. | nouvel exemple `registry/examples/page-summary.jsx` |
| Page d'accueil de section | Globe + cartes de lien vers les pages de la section. | nouvel exemple `registry/examples/page-section.jsx` (s'inspire d'`IndicatorGroupPage`) |
| Page de détail | `MultiCriterionMenu`, puis `Tabs` : onglet « Graphique » (`Chart`), onglet « Données » (`Table`). Le filtre pilote les deux onglets. | nouvel exemple `registry/examples/page-detail.jsx` (reprend le câblage d'`IndicatorExplorer`) |

- Les exemples tournent sur le transport `mock` (fixtures de `src/lib/api/fixtures/`),
  sans configuration.
- Ils sont publiés comme exemples de l'item `pages` (`meta.of: "pages"`).
- `src/page-templates/` n'est pas modifié. Si la page de détail doit un jour remplacer
  `IndicatorExplorer` dans la démo, ce sera une session à part.

---

## 11. Charte rédactionnelle

S'applique à toute prose de la doc, en français comme en anglais.

### 11.1 Phrases

1. Une phrase porte une idée et **au moins un verbe conjugué**. Pas de phrase nominale
   dans la prose. Les titres, les cellules de tableau et les titres de carte peuvent être
   nominaux.
2. Viser **25 mots au plus** par phrase. Au-delà de 35 mots, couper.
3. **Pas de point-virgule** dans la prose. Au plus un tiret d'incise (—) par paragraphe.
   Pas de parenthèse de plus d'une ligne.
4. Voix active, présent, vouvoiement (« Passez `data` au composant », pas « `data` doit
   être passé »).
5. Pas de tournures rhétoriques : « Ce n'est pas X, c'est Y », « Le point important : »,
   « Notez que », « Il faut bien comprendre que ».
6. Un terme technique est défini à sa première occurrence dans la page, ou lié à la page
   qui le définit.

### 11.2 Paragraphes et pages

1. Un paragraphe compte **quatre phrases au plus**.
2. Chaque page et chaque section commencent par ce que le lecteur obtient ou peut faire.
   L'explication du mécanisme vient ensuite.
3. Trois éléments ou plus énumérés → liste. Comparaison selon plusieurs critères →
   tableau. Procédure → `<Steps>`. Mise en garde → `<Callout>`.
4. Aucune référence aux lots internes (P4.2, §5.2, `TEMPLATIZATION_*`,
   `docs-internal/`), ni à l'historique du dépôt.
5. Titres courts, sans point final, en minuscules sauf la première lettre et les noms
   propres. h2 = entrée du sommaire. h3 rare. Jamais de h4.
6. Les identifiants de code, chemins, commandes et noms de props sont entre backticks.

### 11.3 Glossaire (termes fixes)

| Français | Anglais | Sens |
|---|---|---|
| composant | component | Primitive d'interface de `src/components/`. |
| feature | feature | Module de `src/features/`. |
| gabarit de page | page template | Composant de `src/page-templates/`. |
| manifeste | manifest | `config/site.config.json`. |
| token | token | Propriété personnalisée CSS du design system. |
| registry | registry | Index des items installables par `npx shadcn`. |
| item | item | Entrée du registry. |
| thème clair / sombre | light / dark theme | Valeur de `data-theme`. |
| tutoriel | tutorial | Page de la section Tutoriels. |

### 11.4 Anglais

Mêmes règles. Anglais américain, *sentence case* pour les titres, contractions évitées.
La traduction suit le sens, pas les mots : une phrase française longue peut devenir deux
phrases anglaises.

---

## 12. Vérifications communes

À lancer en fin de session, dans cet ordre. Une commande en échec est réparée ou
signalée, jamais ignorée.

```bash
npm run lint
npm run test
npm run build:docs-index      # puis build:registry / build:props / build:tokens si concernés
npm run verify
```

- **Serveur de développement** : l'utilisateur fait tourner la doc dans un PowerShell sur
  `http://localhost:3001` (`npm run dev:docs`). Ne pas en lancer un second. Pour voir le
  site (§3.0), lancer `npm run dev` sur le port 3000 en arrière-plan, puis l'arrêter en
  fin de session. Après un ajout ou un renommage de
  `.mdx`, relancer `npm run build:docs-index` : le module régénéré est rechargé à chaud.
  Si un redémarrage est indispensable, le demander à l'utilisateur. Un `next dev` lancé
  par la session puis arrêté reste parfois vivant sur le port 3000 : le tuer avec
  `taskkill /T /F /PID <pid>`.
- **Contrôle visuel** : avec le MCP Playwright (ou Claude in Chrome s'il est connecté),
  ouvrir les pages touchées en clair **et** en sombre, en largeur 1440 px et 768 px.
  Vérifier l'absence d'erreur dans la console.
- **Tests e2e** : `npm run test:e2e` quand la session touche le chrome, le routage ou un
  composant visuel. Les captures de référence ne sont mises à jour
  (`npm run test:e2e:update`) que si l'écart est voulu, et la session le dit.
- **Pas de commit.** La session termine par un résumé des changements, la liste des
  vérifications et de leur résultat, et un message de commit proposé.
