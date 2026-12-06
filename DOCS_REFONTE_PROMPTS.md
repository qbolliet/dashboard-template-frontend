# Refonte de la documentation — prompts d'exécution

Architecture de référence : [DOCS_REFONTE_ARCHITECTURE.md](./DOCS_REFONTE_ARCHITECTURE.md).
Chaque prompt se lance **dans une session neuve**. Relisez le diff et commitez entre deux
prompts : aucune session ne commite.

Avant le prompt 1, validez les décisions D1 à D8 (§0 de l'architecture). Le prompt 3 les
grave dans les URL.

## Mode d'emploi

### Tableau de bord

| # | Sujet | Modèle | Effort | Plan mode | Dépend de |
|---|---|---|---|---|---|
| 1 | Polices : Inter par défaut, JetBrains Mono dans la doc seulement, composants qui héritent | Sonnet 5.5 | high | non | — |
| 2 | Thème local des cadres d'aperçu et icône soleil/lune | Opus 5.5 | high | non | — |
| 2b | Séparer la documentation et le site : fin de `/demo`, `dev` / `dev:site`, nouvel `eject` | Opus 5.5 | high | **oui** | 1 |
| 3 | Doc bilingue : routes `/[locale]`, arborescence, index, sélecteur de langue | Opus 5.5 | high | **oui** | 2b |
| 4 | Chrome : tableaux, espacements, sidebar, blocs de code, primitives MDX | Opus 5.5 | high | non | 3 |
| 5 | Gabarit des pages Composants/Features, StatCard comme page de référence | Opus 5.5 | high | **oui** | 4 |
| 6 | Composants existants : Tabs, SelectMenu, TypeAwareInput, ConstraintField, Tooltip | Sonnet 5.5 | high | non | 5 |
| 7 | Composants nouveaux : Badge, cartes de lien, Hero, barre d'outils, légendes, icônes, accessibilité | Sonnet 5.5 | high | non | 6 |
| 8 | Features : Chart, Table, Globe | Opus 5.5 | high | non | 5 |
| 9 | Features : CriterionMenu, MultiCriterionMenu, Header, LanguageSwitcher, bouton de thème, Footer | Sonnet 5.5 | high | non | 8 |
| 10 | Design system : données générées, couleurs, typographie, espacements ; suppression de « Tokens » | Opus 5.5 | high | non | 4 |
| 11 | Design system : vue d'ensemble, personnalisation, accessibilité | Opus 5.5 | medium | non | 10 |
| 12 | Section Pages : quatre gabarits de page en aperçu | Opus 5.5 | high | **oui** | 5 |
| 13 | Introduction : présentation, objectif, installation, structure du projet | Opus 5.5 | medium | non | 4 |
| 14 | Tutoriels : API GraphQL, pages depuis le manifeste | Sonnet 5.5 | high | non | 4 |
| 15 | Tutoriels : partir du template, internationalisation, barre de recherche | Sonnet 5.5 | high | non | 14 |
| 16 | Traduction anglaise : Présentation, Introduction, Design system, Pages | Sonnet 5.5 | medium | non | 11, 12, 13 |
| 17 | Traduction anglaise : Composants, Features | Sonnet 5.5 | medium | non | 7, 9 |
| 18 | Traduction anglaise : Tutoriels | Sonnet 5.5 | medium | non | 15 |
| 19 | Finalisation : parité stricte, liens, e2e, pointeurs du dépôt | Sonnet 5.5 | high | non | tous |

Ordre conseillé : 1 → 2 → 2b → 3 → 4 → 5 → (6 → 7) → (8 → 9) → (10 → 11) → 12 → 13 →
(14 → 15) → 16 → 17 → 18 → 19. Les groupes entre parenthèses peuvent s'intercaler
entre eux, mais pas tourner en parallèle : ils modifient tous `src/mdx-components.jsx`,
`docs/playgrounds/index.js` ou les dictionnaires.

### Choix du modèle

- **Opus 5.5** quand une session fixe un motif que d'autres reprendront (2b, 3, 4, 5, 12),
  touche un mécanisme subtil (2 : cascade CSS et contexte React), ou doit condenser
  fidèlement une page longue et technique (8, 10, 11, 13).
- **Sonnet 5.5** quand le motif est déjà posé et que la session l'applique à plusieurs
  pages (6, 7, 9, 14, 15), pour la traduction (16 à 18) et pour la finalisation (19).
- **Haiku 5.5** n'est conseillé pour aucune session. Chacune demande soit de lire du code
  pour décrire un comportement exact, soit de soigner la rédaction.

### Plan mode

Activé quand la session crée une structure dont dépend la suite (2b : surfaces, scripts
et éjection ; 3 : routes et index ;
5 : gabarit de page ; 12 : exemples de pages et aperçu pleine largeur). Relisez le plan
avant d'accepter. Ailleurs, le prompt fixe déjà la conception.

---

## Prompt 1 — Polices

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | high | non | `style: switch to Inter, keep JetBrains Mono for docs only, let components inherit the host font` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §4 et §12), puis CLAUDE.md.
Ne commite pas. Termine par un résumé, le résultat des vérifications et le message de
commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : Inter remplace Geist comme police par défaut du template. JetBrains Mono sert
uniquement à la documentation. Les composants, features et gabarits de page n'imposent
plus aucune police : installés dans un site tiers par la CLI shadcn, ils prennent la
police du site hôte.

Constat (vérifié, ne pas re-déduire) :
- src/app/layout.tsx charge GeistSans et GeistMono (paquet `geist`) et pose leurs
  variables sur <html>.
- src/styles/globals/typography.scss, distribué par l'item `tokens-global`, déclare
  `--font-sans` et `--font-mono` hors couche. Il écrase donc le `--font-sans` de Tailwind
  d'un site hôte.
- `var(--font-mono)` est utilisé dans 18 fichiers SCSS de composants et de features (liste
  : `grep -rn "font-mono" src --include=*.scss`). `var(--font-sans)` apparaît dans Badge,
  Chart, DataTooltip, TableChipRow, TableFilterPopover et PropsTable.
- DocsShell.scss:126 et AboutPage.scss:29 lisent `--font-geist-mono` directement.

À faire :
1. Installer `@fontsource-variable/inter` et `@fontsource-variable/jetbrains-mono`.
   Désinstaller `geist`. Charger Inter avec next/font/local dans src/app/layout.tsx
   (variable `--font-inter` sur <html>, graisses 400 à 700, sous-ensembles latin et
   latin-ext). Si Turbopack refuse un chemin dans node_modules, copier les .woff2 et la
   licence OFL sous src/app/fonts/inter/ (précédent : src/app/fonts/selawik/) et le
   signaler. Lire node_modules/next/dist/docs/ pour l'API next/font de Next 16.
2. src/app/globals.scss (non distribué) : déclarer
   `--font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif, 'Apple Color
   Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji';`, de sorte que le
   preflight Tailwind applique Inter à html. Vérifier dans le navigateur que <body>
   calcule bien Inter.
3. typography.scss : supprimer `--font-sans` et `--font-mono` et réécrire le commentaire
   d'en-tête (les composants héritent de la police du site, pourquoi, et où le template
   choisit Inter).
4. Composants, features (hors src/features/docs/), page-templates :
   - `font-family: var(--font-mono)` → supprimé, remplacé par
     `font-variant-numeric: tabular-nums` quand l'élément affiche des chiffres (cellules,
     valeurs, légendes, compteurs, connecteurs ET/OU…). Pour du texte non numérique,
     simplement supprimé.
   - `font-family: var(--font-sans)` → supprimé, ou `inherit` sur un contrôle de
     formulaire.
   - Vérifier que button, input, select et textarea héritent la police (resets.scss
     peut déjà le faire). Sinon, ajouter `font: inherit` dans le reset, pas composant par
     composant.
   - AboutPage.scss : même traitement.
   - Chercher aussi côté JavaScript (`grep -rni "geist\|ctx.font\|\.font =\|fontFamily"
     src`) : tout texte mesuré ou dessiné (src/utils/text/, globe, graphiques) doit lire
     la police calculée de l'élément, jamais une chaîne en dur.
5. Documentation : charger JetBrains Mono avec next/font/local dans
   src/app/(docs)/layout.jsx (variable `--font-jetbrains-mono` posée sur la racine de
   DocsShell, pas sur <html>). Ajouter dans src/features/docs/_tokens.scss
   `--docs-font-mono: var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo,
   Consolas, monospace;`. Remplacer dans src/features/docs/ toute référence à
   `--font-mono` ou `--font-geist-mono` par `--docs-font-mono`. Le prompt 3 déplacera ce
   layout sous [locale] : garder le chargement de la police facile à déplacer.
6. Garde-fou : créer scripts/check-fonts.js (CommonJS, sans dépendance, même style que
   scripts/check-palette-sync.js) selon §4.2 de l'architecture. Commentaires retirés
   avant analyse. L'ajouter à package.json (`check:fonts`) et à `verify`.
7. Mettre à jour : l'item `tokens-global` (npm run build:registry), le CHANGELOG
   (Changed : police par défaut, Removed : --font-sans/--font-mono de tokens-global), et
   les tests e2e qui dépendaient de Geist (le commit 17ef397 en a corrigé : relire ce
   diff avec `git show 17ef397`).

Vérifications : §12 de l'architecture, plus `npm run check:fonts`. Contrôle visuel :
une page de la doc, /demo/fr et une page indicateur de la démo, en clair et en sombre.
Les chiffres des tableaux et des légendes restent alignés.
```

---

## Prompt 2 — Thème local des cadres d'aperçu

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | non | `fix(theme): scope theme toggles inside preview frames and fix the sun/moon mask` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §1.3, §5 et §12), puis
CLAUDE.md. Ne commite pas. Termine par un résumé, le résultat des vérifications et le
message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : le bouton de thème du header de la doc change toute la page. Le bouton en haut
à droite d'un cadre d'aperçu, et tout bouton de thème rendu dans ce cadre, ne changent
que le cadre. L'animation soleil → lune se joue entièrement partout.

Constat (vérifié en exécutant, ne pas re-déduire) :
- src/components/icons/SunMoonIcon/SunMoonIcon.jsx déclare <mask id="moon-mask"> en dur.
  /features/header en contient 5 : `url(#moon-mask)` résout le premier du document, qui
  appartient à l'icône du header. D'où la lune qui n'apparaît pas dans un cadre.
- SunMoonIcon.scss utilise `[data-theme="dark"] .sun-and-moon …` : vrai dès qu'un
  ancêtre quelconque est sombre, donc faux dans un cadre clair posé sur une page sombre.
- PreviewFrame (src/features/docs/components/PreviewFrame/) pose `data-theme` sur la
  <figure> et garde un `override` local, mais n'isole pas `useTheme()` : le
  <ThemeToggleButton> du playground `header` appelle le toggleTheme global.
- ThemeToggleButton.js anime `document.querySelector('.theme-toggle')`, c'est-à-dire le
  premier bouton du document.

À faire :
1. ThemeProvider.js : exporter le contexte. Créer
   src/features/theme/providers/ThemeScope.js ('use client') selon §5.2 : il fournit le
   même contexte avec `{ theme, toggleTheme, setTheme }` locaux, sans persistance, sans
   toucher à <html> ni à <body>. Docstring Google en anglais, commentaires en français.
   L'exporter depuis l'index de la feature si elle en a un.
2. PreviewFrame : envelopper le contenu dans ThemeScope. Le bouton du cadre et tout
   descendant qui appelle useTheme() pilotent le même état local. Sans geste de
   l'utilisateur, le cadre suit toujours le thème du site. Mettre à jour le long
   commentaire d'en-tête : il doit rester exact.
3. ThemeToggleButton : cibler son bouton par une ref. Le minuteur de classe doit viser
   ce bouton-là.
4. SunMoonIcon : identifiant de masque unique par instance (useId). État de l'icône
   piloté par une propriété personnalisée héritée (§5.3), pour que l'icône suive le
   data-theme le plus proche, sans JS et dès le premier paint. Conserver les courbes et
   durées actuelles, y compris l'asymétrie clair → sombre / sombre → clair (délais et
   durées calculés depuis la propriété avec calc()). Respecter prefers-reduced-motion.
   Déclarer la propriété dans le _tokens.scss ou _colors.scss adéquat du composant, sur
   `:root, [data-theme]` puis `[data-theme="dark"]`.
5. Audit de la règle générale de §5.3 : lister les sélecteurs
   `[data-theme="dark"] .x { propriété }` (descendant + propriété directe) dans src/.
   Les convertir en redéclarations de tokens sur l'élément [data-theme] quand c'est
   possible sans changer le rendu. Pour ceux qui ne le sont pas, laisser un commentaire
   et les lister dans le résumé. Ne pas toucher aux blocs `[data-theme="dark"] { --tokens }`,
   qui sont corrects.
6. Tests :
   - Vitest pour ThemeScope : useTheme() dans le scope renvoie l'état local, toggleTheme
     ne modifie ni document.documentElement.dataset.theme ni localStorage.
   - Vitest pour SunMoonIcon : deux instances ont deux identifiants de masque différents.
   - e2e (e2e/theme-hydration.spec.ts ou un nouveau spec) : sur /features/header, cliquer
     le bouton de thème rendu DANS le cadre change le data-theme du cadre et pas celui de
     <html>. Cliquer le bouton du header de la doc change <html>.

Vérifications : §12 de l'architecture. Contrôle visuel sur /features/header et
/composants/tabs : page claire + cadre sombre, page sombre + cadre clair. La lune et le
soleil s'affichent et s'animent complètement dans les deux cas.
```

---

## Prompt 2b — Séparer la documentation et le site

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | **oui** | `refactor: serve docs and site as separate surfaces, drop the /demo prefix and simplify eject` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout D4, §1.8, §3.0 et §12), puis
CLAUDE.md, puis l'en-tête et l'aide de scripts/eject.js, le job `eject` de
.github/workflows/verify.yml et playwright.config.ts. Lis aussi
node_modules/next/dist/docs/ sur pageExtensions, distDir et output: 'export'. Ne commite
pas. Termine par un résumé, le résultat des vérifications et le message de commit
proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : `npm run dev` ne sert que la documentation. `npm run dev:site` sert le site
piloté par le manifeste à la racine (/fr/…), sans préfixe /demo. `npm run eject` repart
d'un site vierge, avec ou sans la documentation.

Étape 0 — preuve de faisabilité, AVANT tout le reste :
- Sur une route jetable, vérifier que l'App Router de Next 16 et Turbopack traitent
  `page.site.jsx` et `layout.site.jsx` comme des fichiers spéciaux quand pageExtensions
  contient 'site.jsx', et les ignorent sinon. Vérifier en `next dev` ET en `next build`
  avec output: 'export'.
- Si ça marche : mécanisme principal de §3.0. Sinon : repli de §3.0 (la doc devient un
  projet Next dans docs/). Dans les deux cas, dire dans le plan ce qui a été constaté et
  supprimer la route jetable.

À faire ensuite :
1. Surfaces selon §3.0 : renommer les fichiers de route de src/app/(docs)/ et de
   src/app/(site)/, en remontant le site de (site)/demo/[locale] à (site)/[locale] et
   (site)/demo/page à (site)/page. Garder l'extension nue aux fichiers communs.
   next.config.ts lit SURFACE (défaut docs) pour pageExtensions et distDir. Commentaires
   de next.config.ts et de src/app/layout.tsx réécrits : ils décrivent aujourd'hui /demo.
2. package.json : `dev` (doc), `dev:site` (site, port 3001), `build` (les deux surfaces,
   l'une après l'autre), `build:site`, `build:docs` (inchangé dans son rôle : export de
   la doc pour GitHub Pages), `dev:mock` et `dev:api` côté site. Utiliser cross-env.
   Ajouter `.next-docs/` et `out-site/` au .gitignore si besoin.
3. Supprimer DEMO_BASE_PATH (src/utils/navigation/basePaths.js) et toutes ses lectures
   (`grep -rn "DEMO_BASE_PATH\|/demo" src scripts e2e config`). Simplifier
   localeInitScript, LocaleRedirect, LocaleProvider, localePath, resolveNavigationTree,
   homeConfig et build-search-index en conséquence. Mettre à jour leurs tests.
4. scripts/eject.js réécrit selon §3.0 (sans option, et --keep-docs). Garder ses
   principes : aucune dépendance, passe à blanc complète avant la première écriture,
   échec bruyant sur motif périmé, EOL préservées, arbre git propre exigé. Le manifeste
   minimal est écrit par le script et validé par `npm run validate:config` dans le job
   CI. Mettre à jour HELP.
5. CI : verify.yml construit les deux surfaces. Le job `eject` couvre les deux modes et
   lance `npm run verify` puis le build sur la copie éjectée. docs.yml reste sur
   build:docs.
6. Playwright : deux projets (docs sur 3000, site sur 3001), chacun avec son webServer.
   Répartir les specs : i18n.spec.ts, navigation.spec.ts et les parties site de
   language-switcher.spec.ts, smoke.spec.ts, responsive.spec.ts et a11y-contrast.spec.ts
   visent le site. e2e/helpers/locale.ts et routes.ts perdent le préfixe /demo.
7. Doc existante : réécrire ce qui décrit /demo ou l'ancien eject
   (docs/content/introduction/installation.mdx, docs/content/guides/
   partir-du-template.mdx, internationalisation.mdx, pages-depuis-json.mdx). Retirer le
   lien « Démonstration » de DocsHeader. Ne pas réécrire le reste de ces pages : les
   prompts 13 à 15 s'en chargent. README.md, CONTRIBUTING.md et CLAUDE.md : commandes
   et description des deux surfaces.
8. CHANGELOG : Changed (dev ne sert plus que la doc, le site est à la racine en
   dev:site), Removed (préfixe /demo, DEMO_BASE_PATH), Changed (eject).

Vérifications : §12 de l'architecture, plus `npm run build`, `npm run build:docs`,
`npm run test:e2e` (les deux projets), et sur une copie hors de l'arbre de travail
`node scripts/eject.js --yes --force` puis `npm run verify && npm run build`, dans les
deux modes. Contrôle visuel : la doc sur 3000 ne répond plus sur /demo, le site sur 3001
sert /, /fr, /en et une page indicateur.
```

---

## Prompt 3 — Documentation bilingue et nouvelle arborescence

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | **oui** | `feat(docs): serve the documentation in French and English under /[locale] with sections as labels` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §0, §2, §3 et §12), puis
CLAUDE.md, puis docs-internal/LANGUAGE_SWITCHER_ARCHITECTURE.md pour l'infrastructure de
langue existante. Ne commite pas. Termine par un résumé, le résultat des vérifications et
le message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : la documentation est servie sous /fr/… et /en/…, avec l'arborescence de §2,
des sections qui ne sont plus des pages, un sélecteur de langue dans le header et des
libellés de chrome traduits. Cette session ne rédige AUCUN contenu : elle déplace les
fichiers existants et met en place la mécanique. Le contenu anglais sera écrit plus tard
(prompts 16 à 18) : en attendant, le repli de D8 affiche le français.

À faire :
1. Contenu (déplacements seulement, avec `git mv` pour garder l'historique) :
   - docs/content/** → docs/content/fr/**, avec les nouveaux slugs de §2.1.
   - Transitoires, jusqu'aux prompts qui les traiteront : `fondations/tokens.mdx` →
     `design-system/tokens.mdx` (supprimé au prompt 10), `fondations/theme-sombre.mdx` →
     `design-system/dark-theme.mdx` (fusionné au prompt 11), `features/filter.mdx` reste
     `features/filter.mdx` (découpé aux prompts 6 et 9).
   - Supprimer les index de section (D3) et les coquilles `blocks/page-entite.mdx` et
     `blocks/filtre-chart-table.mdx`. Le contenu utile de `composants/index.mdx` (lecture
     d'une page, table des props) n'est pas perdu : le copier dans le résumé de fin de
     session, le prompt 5 le réutilisera.
   - Créer les `_meta.json` (fr et en) et une arborescence `docs/content/en/` avec ses
     seuls `_meta.json`. Libellés : §2.
   - Retirer le `# Titre` du corps de chaque MDX (le chrome le rendra) et les commentaires
     JSX « Coquille posée en P4.2… ».
   - Réécrire les liens internes en chemins sans préfixe (§2.1, §3.3).
2. scripts/build-docs-index.js selon §3.3 : langues lues dans config/site.config.json,
   `_meta.json`, refus d'un index.mdx de section, repli et `fallback: true`, ordre de
   lecture (Présentation, puis sections), vérification des liens internes et des ancres,
   option `--strict`. `npm run verify` l'appelle SANS `--strict` pour l'instant (le
   prompt 19 le passera en strict). Tests Vitest des fonctions pures du script si elles
   peuvent être extraites sans dépendance.
3. Routes selon §3.2, avec la convention de nommage choisie au prompt 2b (suffixe
   .docs.jsx, ou projet docs/ si le repli a été appliqué) : page racine (LocaleRedirect,
   <noscript>, alternates), layout [locale] (DocsShell + police JetBrains Mono déplacée
   depuis l'ancien layout + dictionnaire), page [locale]/[[...slug]] (metadata localisée,
   alternates hreflang, `mdxComponentsFor(locale)`). Lire node_modules/next/dist/docs/
   pour les layouts à paramètres et generateStaticParams imbriqués de Next 16. Vérifier
   que `npm run dev` sert toujours le site.
4. src/app/layout.tsx : vérifier que le script de langue (simplifié au prompt 2b)
   couvre la doc. Mettre à jour les commentaires qui décrivent la doc comme monolingue.
5. Chrome : DocsShell, DocsSidebar, DocsBreadcrumb, DocsToc, DocsPagination et DocsHeader
   reçoivent la langue et lisent l'index de leur langue. Sections non cliquables dans la
   sidebar et le fil d'Ariane. « Présentation » en tête de sidebar. La pagination
   précédent/suivant est conservée et suit l'ordre de lecture. En-tête de page rendu par
   le chrome depuis le frontmatter (title, description), en <header> au-dessus de
   l'<article> : un simple rendu sobre suffit, le prompt 4 le stylera.
6. Libellés selon §3.4 : namespace `docs` dans src/i18n/dictionaries/fr.js et en.js,
   DocsLocaleProvider, aucun import de src/i18n/ dans src/features/docs/. Les libellés
   des playgrounds acceptent `{ fr, en }` (adapter PlaygroundControlPanel et
   ComponentPlayground). Ne traduire ici que le chrome, pas les playgrounds eux-mêmes.
   `npm run check:i18n -- --strict` doit passer.
7. DocsLocaleSwitcher selon §3.5, dans le header.
8. Bandeau de repli (D8) : `<Callout>` n'existe pas encore (prompt 4). Créer ici un rendu
   minimal dans le chrome, que le prompt 4 remplacera par Callout.
9. Hors de la doc : e2e/helpers/routes.ts et tous les specs qui visent des chemins de la
   doc, scripts/eject.js (chemins de la doc qu'il retire ou réécrit), README.md,
   CONTRIBUTING.md, CLAUDE.md (chemin du guide d'internationalisation),
   DESIGN_SYSTEM.md (pointeurs). Chercher avec
   `grep -rn "fondations/\|composants/\|/guides/\|/blocks/\|introduction/" --
   ':!docs/content' ':!node_modules'`.
10. Test de l'éjection : `node scripts/eject.js --dry-run` ne doit plus référencer
    d'anciens chemins.

Vérifications : §12 de l'architecture, plus `npm run build` (export des pages fr et en)
et `npm run test:e2e`. Contrôle visuel : /, /fr, /en (bandeau de repli),
/fr/components/stat-card, passage fr ↔ en par le sélecteur sur une page avec ancre. Le
site (`npm run dev`, port 3000) sert toujours /fr ; la doc est sur `npm run dev:docs`
(port 3001).
```

---

## Prompt 4 — Chrome de la documentation et primitives MDX

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | non | `style(docs): GFM tables, tighter header spacing, rail sidebar, prototype code blocks and MDX primitives` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §1, §6, §7 et §12), puis
CLAUDE.md. Ouvre design-system/project/ds/typography.html, foundations.html, spacing.html
et tables.html, ainsi que design-system/project/styles/ds.css et scripts/ds-shell.jsx :
ce sont les modèles de mise en page. Ne commite pas. Termine par un résumé, le résultat
des vérifications et le message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : la mise en page de la doc reprend l'espacement du prototype et devient la base
commune de toutes les pages.

À faire :
1. Tableaux Markdown : ajouter `remark-gfm` (version compatible @mdx-js 3) à
   next.config.ts sous forme sérialisable, comme remark-frontmatter. Mettre à jour le
   commentaire qui dit que remark-frontmatter est le seul greffon. Vérifier qu'un
   tableau de /fr/introduction/installation et de /fr/introduction/project-structure
   s'affiche en <table> stylée par src/styles/pages/_api-table.scss (ou un style de
   tableau de prose dédié s'il rend mieux).
2. Mise en page selon §6.1 : largeur de colonne, espace header → fil d'Ariane, en-tête
   de page (titre + description) stylé, h2 sans bordure, rythme vertical. Exprimer les
   valeurs avec les tokens de typography.scss. Ne créer un token --docs-* que si une
   valeur est réutilisée ou doit être personnalisable, et le dériver par calc() quand
   c'est possible.
3. Sidebar selon §6.3 (D5) et header selon §6.2.
4. Blocs de code selon §6.4 : DocsCodeBlock, `code` en ligne, PropsTable et toutes les
   métadonnées techniques de la doc utilisent --docs-font-mono. Tokens --docs-code-*
   dans src/features/docs/_colors.scss, variantes sombres comprises.
5. Primitives MDX de §7 marquées P4 : Callout, Steps/Step, CardLinks/CardLink. Chacune
   dans src/features/docs/components/<Nom>/ (jsx, scss, _tokens.scss, _colors.scss),
   Server Component sauf nécessité, docstring Google en anglais, commentaires en
   français, libellés par props. Les enregistrer dans src/mdx-components.jsx. Remplacer
   le bandeau de repli provisoire du prompt 3 par un Callout.
6. Ajouter un tableau « Primitives MDX » à jour dans le commentaire d'en-tête de
   src/mdx-components.jsx, qui renvoie à §7 de l'architecture.
7. Pages existantes : ne pas réécrire la prose. Corriger seulement ce qui casse
   visuellement (HTML brut, styles en ligne, tableaux mal formés).

Vérifications : §12 de l'architecture. Contrôle visuel en 1440 px et 768 px, clair et
sombre, sur /fr, /fr/introduction/installation, /fr/introduction/project-structure,
/fr/features/chart et /fr/tutorials/graphql-api. Comparer avec typography.html et
tables.html du prototype ouverts côte à côte (servir design-system/project avec
`npx serve` ou ouvrir le fichier). `npm run test:e2e`, et mise à jour des captures de
référence si l'écart est voulu.
```

---

## Prompt 5 — Gabarit des pages Composants et Features

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | **oui** | `feat(docs): uniform component page template with top controls, behaviour cards and use cases` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §7, §8 dont §8.4, §11 et
§12), puis CLAUDE.md. Ouvre design-system/project/ds/stat-card.html, tables.html et
design-system/project/tweaks-panel.jsx comme modèles. Ne commite pas. Termine par un
résumé, le résultat des vérifications et le message de commit proposé dans
DOCS_REFONTE_PROMPTS.md.

Objectif : poser le gabarit unique de §8.1 et l'appliquer à la page StatCard, qui sert
ensuite de référence aux prompts 6 à 9.

Déjà en place depuis le prompt 3 (à réutiliser, pas à refaire) :
- L'index généré (@docs/__docs__) porte `registryItem` dans `DOCS_PAGES[locale][path]`
  quand le frontmatter le déclare ; l'en-tête de page est rendu par
  src/features/docs/components/DocsPage/.
- Les libellés des playgrounds (`label`, `labels` d'options, `placeholder`, `hint`) et les
  valeurs par défaut textuelles acceptent `{ fr, en }`, résolus par
  src/features/docs/utils/localizeText.js dans PlaygroundControlPanel et
  ComponentPlayground.
- Libellés du chrome : namespace `docs` des dictionnaires. Les composants clients les lisent
  par `useDocsLocale()` ; un Server Component (comme PropsTable) les reçoit en props, liés
  par `mdxComponentsFor(locale, labels)` dans src/mdx-components.jsx. Une nouvelle
  primitive serveur qui affiche du texte suit le même chemin.
- build-docs-index ignore déjà les fichiers préfixés par `_`.

À faire :
1. En-tête de page de composant : quand le frontmatter porte `registryItem`, le chrome
   ajoute sous la description la commande d'installation copiable. L'URL du registry
   vient de la même source que scripts/build-registry.js (REGISTRY_BASE_URL) : ne pas la
   coder en dur.
2. ComponentPlayground refondu selon §8.1 (ligne 2) et §8.2 : barre de contrôles en haut,
   puis le rendu dans le PreviewFrame, puis le code généré. Les contrôles reprennent le
   rendu des tweaks du prototype (interrupteurs, contrôles segmentés, champs). Le
   schéma des playgrounds ne change pas, sauf si c'est indispensable : dans ce cas,
   migrer les 13 schémas existants dans la même session.
3. Primitives Behaviors/Behavior et UseCase (§7). UseCase = titre (h3, entrée du
   sommaire), texte court, puis ComponentPreview de l'exemple nommé.
4. Page /fr/components/stat-card réécrite selon le gabarit et la charte (§11) :
   description, Aperçu, Comportements (formats, pilule d'évolution, teintes, densité,
   carte-lien / carte-bouton, grille auto-adaptative…, à vérifier dans le code de
   StatCard et CardGrid), Usages (s'appuyer sur les exemples stat-card-*), API
   (PropsTable de StatCard et de CardGrid). Libellés du playground en `{ fr, en }`.
5. Documenter le gabarit pour les sessions suivantes : un fichier
   docs/content/_TEMPLATE.component.mdx ignoré par build-docs-index (préfixe `_`), qui
   montre la structure commentée. Y reprendre en commentaire les idées utiles de
   l'ancienne page « Composants », conservées en §8.4 de l'architecture (playground vs
   exemples, cadre d'aperçu au thème local, table des props générée).

Vérifications : §12 de l'architecture. Contrôle visuel de /fr/components/stat-card en
1440 px et 768 px, clair et sombre, cadre au thème inversé. Le code généré se colle tel
quel dans un fichier vierge.
```

---

## Prompt 6 — Composants existants

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | high | non | `docs(components): rewrite Tabs, SelectMenu, TypeAwareInput, ConstraintField and Tooltip pages on the shared template` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §8, §11 et §12), puis
CLAUDE.md, puis docs/content/_TEMPLATE.component.mdx et la page de référence
docs/content/fr/components/stat-card.mdx. Ne commite pas. Termine par un résumé, le
résultat des vérifications et le message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : cinq pages de composant au gabarit de §8.1, en français.

Pages : tabs, select-menu, type-aware-input (couvre aussi CalendarMonth), constraint-field,
tooltip (couvre aussi DataTooltip). Les quatre dernières sortent de
docs/content/fr/features/filter.mdx : y prendre le contenu qui les concerne, puis retirer
de filter.mdx leurs playgrounds et sections. filter.mdx garde le reste jusqu'au prompt 9.

Pour chaque page :
- frontmatter complet (registryItem compris), description d'une phrase avec un verbe ;
- Aperçu : le playground existant, libellés passés en `{ fr, en }` (anglais compris :
  ce sont des libellés courts) ;
- Comportements : lire le code du composant (clavier, accessibilité, états, limites) et
  en tirer 3 à 8 cartes exactes. Ne rien affirmer que le code ne fait pas ;
- Usages : un UseCase par exemple de registry pertinent (`registry/examples/<nom>-*.jsx`).
  Si un paramétrage saillant n'a pas d'exemple, en créer un dans registry/examples/
  (en-tête de commentaire comme les autres), puis `npm run build:registry` ;
- API : PropsTable du ou des composants couverts.
Respecter la charte §11 : relire chaque paragraphe contre les règles 11.1 et 11.2 avant
de finir.

Vérifications : §12 de l'architecture (`npm run build:props -- --strict` compris).
Contrôle visuel de chaque page, clair et sombre.
```

---

## Prompt 7 — Composants nouveaux

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | high | non | `docs(components): add Badge, link cards, Hero, toolbar, legends, icons and accessibility primitives pages` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §8, §11 et §12), puis
CLAUDE.md, puis docs/content/_TEMPLATE.component.mdx et
docs/content/fr/components/stat-card.mdx. Ne commite pas. Termine par un résumé, le
résultat des vérifications et le message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : documenter les composants du registry qui n'ont pas encore de page, au
gabarit de §8.1, en français.

Pages (§8.3) : badge, link-cards (LinkCard, LinkCardsSection, LargeButton), hero,
toolbar (HoverToolbar, ToolbarButton, descripteurs de toolbar-tools), legends
(ChannelLegend, SizeLegend, LegendGlyph), icons, accessibility-primitives (SkipLink,
VisuallyHidden, AccessibleIcon).

Pour chaque page :
1. Lire le composant, ses props (PropsTable) et ses usages réels dans src/ pour décrire
   ce qu'il fait vraiment.
2. Créer le playground dans docs/playgrounds/<nom>.jsx sur le modèle de stat-card.jsx
   (controls, scaffold, toProps, hint) et l'enregistrer dans docs/playgrounds/index.js
   (carte d'import littérale). Libellés `{ fr, en }`. Contrôles limités aux props
   qu'un intégrateur règle vraiment.
3. icons : pas de playground. Une galerie (nouvelle primitive `<IconGallery>` ajoutée au
   catalogue §7 et à src/mdx-components.jsx) : chaque icône avec son nom, copiable au
   clic sous la forme de l'import. Les icônes héritent de currentColor : le montrer.
4. accessibility-primitives : page plus courte. Un playground léger pour SkipLink suffit.
   Les deux autres sont décrits par un UseCase chacun.
5. Créer les exemples de registry manquants pour les Usages, puis
   `npm run build:registry` sans avertissement.
6. Comportements et API comme au prompt 6.
7. Vérifier dans registry/registry.json qu'aucun item ui/block rendu ne reste sans page
   (§8.3). Signaler les oublis dans le résumé.
Respecter la charte §11.

Vérifications : §12 de l'architecture. Contrôle visuel de chaque page, clair et sombre.
```

---

## Prompt 8 — Features : Chart, Table, Globe

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | non | `docs(features): rewrite Chart, Table and Globe pages on the shared template` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §8, §11 et §12), puis
CLAUDE.md, puis docs/content/_TEMPLATE.component.mdx et
docs/content/fr/components/stat-card.mdx. Ne commite pas. Termine par un résumé, le
résultat des vérifications et le message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : réécrire docs/content/fr/features/{chart,table,globe}.mdx au gabarit de §8.1.

Ces pages sont longues et exactes (chart.mdx : 258 lignes). Le travail consiste à
réorganiser et condenser, pas à réinventer :
1. Inventorier chaque affirmation de la page actuelle. La classer : description,
   comportement (→ carte Behavior), paramétrage saillant (→ UseCase), contrat de données
   (→ API), ou détail d'implémentation (→ supprimé de la doc, vérifier qu'il figure en
   commentaire dans le code, sinon l'y ajouter).
2. Vérifier chaque comportement retenu dans le code de la feature. Corriger ce qui a
   changé depuis la rédaction.
3. Chart : les Comportements couvrent au moins le choix automatique du tracé selon les
   types de x/y/z/hue, l'axe des valeurs et le zéro, le zoom (brush, molette, zoom
   initial), la 3e dimension (densité ou bulles), le formatage par les métadonnées,
   l'agrégation côté API. Un tableau « types de variables → tracé » est bienvenu dans
   Comportements ou juste après.
4. Table : tri, filtre par valeurs, retrait de colonne, réinitialisation, exports,
   copie de requête, codes et libellés, mode statique vs mode distant (un tableau
   comparatif). Modèle de cartes : design-system/project/ds/tables.html.
5. Globe : calques points et flux, encodage hue/taille, légende et tooltip, usage
   décoratif, barre d'outils.
6. Usages : un UseCase par exemple de registry pertinent. Ne pas tous les mettre :
   choisir ceux qui correspondent à un usage courant et le dire dans le titre (« Comparer
   plusieurs pays sur une période »).
7. API : PropsTable, plus un paragraphe « Données attendues » (forme de `data`, hooks
   `useFactTableWithMetadata`, `useAggregatedChart`…) avec un bloc de code court.
8. Libellés des playgrounds en `{ fr, en }`.
Respecter la charte §11. Une page plus courte et juste vaut mieux qu'une page complète
et touffue.

Vérifications : §12 de l'architecture. Contrôle visuel des trois pages, clair et
sombre, cadre au thème inversé (le globe et les graphiques relisent les tokens).
`npm run test:e2e` (edge-cases.spec.ts vise ces pages).
```

---

## Prompt 9 — Features : filtres, header, langue, thème, footer

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | high | non | `docs(features): split filter docs into CriterionMenu and MultiCriterionMenu, add theme toggle and footer pages` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §8, §11 et §12), puis
CLAUDE.md, puis docs/content/_TEMPLATE.component.mdx et
docs/content/fr/features/chart.mdx (page de feature de référence). Ne commite pas.
Termine par un résumé, le résultat des vérifications et le message de commit proposé
dans DOCS_REFONTE_PROMPTS.md.

Objectif : terminer la section Features (§8.3) au gabarit de §8.1, en français.

1. criterion-menu et multi-criterion-menu : découper ce qui reste de
   docs/content/fr/features/filter.mdx, puis supprimer filter.mdx et réécrire les liens
   qui y menaient (le contrôle de liens de build-docs-index les signale). Comportements
   de MultiCriterionMenu : parenthèses et connecteurs, précédence, valeurs dépendantes,
   filtre latent et menus chaînés, sortie `structuredFilters`, clause lisible. Un
   schéma ou un tableau pour le ET obtenu par le filtre latent.
2. header : barre horizontale ou rail latéral selon la profondeur de l'arbre (préciser
   le seuil en lisant src/features/header/), barre de recherche (renvoi au tutoriel
   /tutorials/search-bar), bouton de thème. Le playground header contient un bouton de
   thème : vérifier qu'il ne bascule que le cadre (prompt 2).
3. language-switcher : reprendre la page existante au gabarit.
4. theme-toggle (item `theme`) et footer : nouvelles pages et nouveaux playgrounds, sur le
   modèle des prompts 6 et 7.
5. Libellés des playgrounds en `{ fr, en }`.
Respecter la charte §11.

Vérifications : §12 de l'architecture. Contrôle visuel de chaque page, clair et sombre.
`npm run test:e2e` (language-switcher.spec.ts et visual.spec.ts visent ces pages).
```

---

## Prompt 10 — Design system : planches

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | non | `feat(docs): colors, typography and spacing pages generated from the global tokens; drop the tokens reference` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §4, §7, §9, §11 et §12), puis
CLAUDE.md. Ouvre design-system/project/ds/foundations.html, typography.html et
spacing.html : leur mise en page est le modèle, leurs valeurs ne le sont pas. Ne commite
pas. Termine par un résumé, le résultat des vérifications et le message de commit
proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : trois pages très proches du prototype, qui montrent les valeurs réelles des
tokens globaux du site.

1. scripts/build-tokens-doc.js : émettre en plus docs/__tokens-global__.json (§9.2),
   restreint à src/styles/globals/primitives/, src/styles/globals/tokens/ et
   src/styles/globals/typography.scss, avec pour chaque token son nom, son fichier, sa
   valeur claire, sa valeur sombre si elle diffère, et sa chaîne de dérivation. Fichier
   commité, sans horodatage. Câblé là où build:tokens l'est déjà.
2. Planches (§7, primitives P10) dans src/features/docs/components/foundations/ (un
   dossier par planche ou un dossier commun, au choix, en respectant la structure de
   CLAUDE.md) : Server Components qui importent le JSON. Libellés et textes d'usage par
   props, depuis la page MDX. Les échantillons de couleur utilisent hsl(var(--token)) et
   restent justes dans un cadre au thème local. Les valeurs (rem, px, HSL) s'affichent en
   --docs-font-mono.
3. Pages :
   - /fr/design-system/colors : tokens sémantiques par rôle (texte, fond, surface,
     bordure, primaire, statut), échelle neutre, échelle primaire, statuts, comparaison
     clair/sombre côte à côte (ThemeComparison : deux cadres au data-theme fixé), règles
     d'utilisation (en cartes Behaviors).
   - /fr/design-system/typography : police (Inter par défaut, héritée par les
     composants, avec un Callout qui explique la règle de §4 et tabular-nums ; JetBrains
     Mono présentée comme police du code de la doc seulement), échelle des tailles avec
     usage, graisses, interlignes, exemple en contexte.
   - /fr/design-system/spacing : espacements, rayons (dont full vs pill), ombres,
     transitions et courbe --ease-collapse, z-index, composition.
   Rester au niveau des tokens globaux : aucun token de feature ni de composant.
   Valeurs manquantes ou en trop par rapport au prototype : c'est attendu, suivre le site.
4. Supprimer docs/content/fr/design-system/tokens.mdx, le composant TokenReference et son
   enregistrement MDX. Garder public/tokens.json s'il sert ailleurs (vérifier avec grep),
   sinon retirer sa génération et le dire. Réécrire les liens vers /design-system/tokens.
5. Mettre à jour DESIGN_SYSTEM.md (pointeurs) et le CHANGELOG.
Respecter la charte §11 pour les textes d'introduction et d'usage.

Vérifications : §12 de l'architecture (`npm run build:tokens -- --strict` compris).
Contrôle visuel des trois pages à côté du prototype, en 1440 px et 768 px, clair et
sombre. Modifier une valeur de typography.scss, relancer build:tokens, constater que la
page suit, puis annuler la modification.
```

---

## Prompt 11 — Design system : vue d'ensemble, personnalisation, accessibilité

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | medium | non | `docs(design-system): rewrite overview, customization and accessibility pages` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §5, §9, §11 et §12), puis
CLAUDE.md. Ne commite pas. Termine par un résumé, le résultat des vérifications et le
message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : les pages de texte de la section Design system, selon §9.1.

1. /fr/design-system/overview : décrire globalement le design system, la logique de
   tokens en quatre niveaux (TokenCascade), le thème clair/sombre (data-theme, script
   anti-flash, portée locale dans un sous-arbre, cadre d'aperçu comme démonstration).
   Dire qu'on peut personnaliser le design system et renvoyer vers
   /design-system/customization. CardLinks vers colors, typography, spacing.
   Sources : l'actuel overview (ex-design-system.mdx) et dark-theme.mdx.
2. /fr/design-system/customization : niveaux A à D avec leurs TokenPlayground, choix du
   niveau (un tableau), échappatoires JavaScript, puis la partie technique de
   dark-theme.mdx (où redéfinir quoi, `:root, [data-theme]`, écrire un composant qui
   bascule seul, règle de §5.3). Supprimer ensuite dark-theme.mdx et réécrire ses liens.
3. /fr/design-system/accessibility : compléter la page squelette en lisant
   src/hooks/accessibility/, src/utils/accessibility/, src/components/common/ et
   e2e/a11y-contrast.spec.ts. Conventions ARIA, focus visible, navigation clavier,
   contrastes vérifiés, mouvement réduit, langue des passages. Behaviors pour les
   garanties, Steps pour « vérifier un nouveau composant ».
4. Condenser : chaque page doit être nettement plus courte que la somme de ses sources.
   Ce qui relève de l'implémentation retourne en commentaire dans le code.
Respecter la charte §11.

Vérifications : §12 de l'architecture. Contrôle visuel des trois pages, clair et sombre.
```

---

## Prompt 12 — Section Pages

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | **oui** | `feat(docs): Pages section with home, summary, section landing and detail page previews` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §7, §10, §11 et §12), puis
CLAUDE.md, puis src/page-templates/ (HomePage, IndicatorGroupPage, IndicatorPage,
IndicatorExplorer) et la page actuelle docs/content/fr/pages/detail.mdx (ex
page-indicateur). Ne commite pas. Termine par un résumé, le résultat des vérifications et
le message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : la section Pages de §10, qui remplace l'ancienne section Blocks. Depuis le
prompt 2b, c'est le seul endroit où le lecteur de la doc voit des pages complètes.

1. PagePreview (§7) : aperçu pleine largeur d'un exemple de registry, dans un
   PreviewFrame (thème local), à hauteur fixe réglable avec défilement interne, suivi du
   code copiable (onglets Aperçu / Code, ou code repliable sous l'aperçu : choisir le plus
   lisible et le justifier). Gérer `layout: wide` dans le chrome (sommaire masqué,
   colonne élargie).
2. Exemples de registry, publiés sous l'item `pages` (`meta.of: "pages"`) :
   - page-home.jsx : la page d'accueil du site (`npm run dev`, /fr : Hero +
     LinkCardsSection), à
     partir de HomePage, avec des données en dur ou les fixtures ;
   - page-summary.jsx : une rangée de StatCard (CardGrid) puis une Table, sur les
     fixtures ;
   - page-section.jsx : un Globe puis des cartes de lien vers les pages d'une section ;
   - page-detail.jsx : MultiCriterionMenu, puis Tabs avec l'onglet « Graphique » (Chart
     via useAggregatedChart) et l'onglet « Données » (Table en mode distant). Le filtre
     pilote les deux onglets. Reprendre le câblage d'IndicatorExplorer.
   Chaque exemple fonctionne sans configuration, sur le transport mock. Ne pas modifier
   src/page-templates/. `npm run build:registry` sans avertissement.
3. Pages MDX home, summary, section, detail (layout: wide) : description, PagePreview,
   Comportements (composition : un seul filtre pour tout, qui agrège, le schéma décide du
   tracé… reprendre ce qui est juste dans detail.mdx), puis « Adapter la page » en Steps.
   Lien vers /tutorials/pages-from-json pour brancher un gabarit sur le manifeste.
4. Vérifier que plus aucune page ni aucun lien ne mentionne « Blocks » ou « bloc » au
   sens de l'ancienne section.
Respecter la charte §11.

Vérifications : §12 de l'architecture. Contrôle visuel des quatre pages en 1440 px et
768 px, clair et sombre, cadre au thème inversé. Dans page-detail, appliquer un filtre et
vérifier que le graphique et le tableau changent tous les deux.
```

---

## Prompt 13 — Introduction

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | medium | non | `docs(introduction): rewrite overview, objective, installation and project structure` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §2, §11 et §12), puis
CLAUDE.md et README.md. Ne commite pas. Termine par un résumé, le résultat des
vérifications et le message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : réécrire les quatre pages d'entrée, en français.

1. /fr (Présentation, docs/content/fr/index.mdx) : description synthétique du projet. Un
   template de dashboard qu'on peut reprendre en entier, ou dont on peut piocher les
   composants un par un. Il est conçu d'abord pour visualiser et explorer des données.
   Puis ce qu'il contient (navigation, filtres, graphiques, tableaux, design system), en
   CardLinks vers les sections. Puis « Par où commencer » : deux chemins (nouveau
   projet → installation ; projet existant → un composant). Page courte.
2. /fr/introduction/objective (titre « Objectif ») :
   - raison d'être, formulée par l'utilisateur (garder le sens, réécrire selon la
     charte) : le template est plus efficace sur le plan du calcul que Streamlit ou
     dbcharts. Il permet donc des sites plus généraux et plus ambitieux. Il réduit en même
     temps la quantité de code à écrire, pour que des développeurs dont le développement
     web n'est pas le cœur de métier se l'approprient facilement. Ne citer que ces deux
     outils ;
   - étayer l'efficacité par des faits tirés du code, sans chiffre ni benchmark inventé :
     filtres évalués par l'API et non sur des lignes chargées dans le navigateur,
     agrégations calculées côté API (`getAggregates`, `useAggregatedChart`), pagination
     des lignes, cache et déduplication des requêtes (SWR), export statique servi sans
     serveur applicatif, interactions qui ne relancent aucun calcul côté serveur. La
     comparaison avec Streamlit peut citer son modèle d'exécution (le script Python est
     ré-exécuté à chaque interaction) : le vérifier dans la doc officielle de Streamlit
     avant de l'écrire, et ne rien affirmer sur dbcharts qu'on n'a pas vérifié ;
   - étayer la réduction du code par des faits : pages générées depuis le manifeste JSON,
     choix automatique du graphique selon les types de variables, métadonnées de colonnes
     qui typent et formatent tableau et graphique, composants installables un par un par
     la CLI ;
   - à qui il s'adresse : les data scientists qui doivent industrialiser un modèle et
     publier ses résultats, et les développeurs qui travaillent sur des données à
     visualiser. Ce que chacun y trouve, en une liste ou un tableau.
3. /fr/introduction/installation : deux voies (partir du template ; installer un
   composant dans un projet existant). Ne pas mentionner le fork. Steps pour chaque
   voie, réglages uniques (alias @/, tokens globaux) en Steps ou Callout, tableau des
   URL servies, exemple complet raccourci. Rappeler qu'un composant installé hérite de la
   police du site (§4). Renvoi vers /tutorials/start-from-template pour l'éjection.
4. /fr/introduction/project-structure : garder le fond, réécrire selon la charte. Les
   tableaux doivent s'afficher en tableaux. L'arborescence en bloc de code, les règles de
   dépendance en liste, l'exemple complet conservé mais introduit en une phrase par
   étape (Steps).
5. Vérifier chaque commande et chaque chemin cité dans le dépôt.
Respecter strictement la charte §11 : ces pages sont les plus lues.

Vérifications : §12 de l'architecture. Contrôle visuel des quatre pages, clair et sombre.
```

---

## Prompt 14 — Tutoriels : API GraphQL, pages depuis le manifeste

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | high | non | `docs(tutorials): rewrite the GraphQL API and manifest pages tutorials` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §2, §7, §11 et §12), puis
CLAUDE.md. Ne commite pas. Termine par un résumé, le résultat des vérifications et le
message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : réécrire deux tutoriels pour qu'ils soient lisibles et homogènes avec le reste
de la doc. Le fond technique est conservé.

Pages :
- /fr/tutorials/graphql-api, titre « Connecter le dashboard à son API GraphQL »
  (603 lignes aujourd'hui) ;
- /fr/tutorials/pages-from-json, titre « Ajouter des pages depuis le manifeste JSON ».

Pour chaque page :
1. Ouvrir la page dans le navigateur et lister les problèmes de mise en page : tableaux,
   blocs de code trop longs, listes imbriquées, paragraphes-murs, titres trop profonds.
2. Structure de tutoriel : ce qu'on obtient à la fin (une phrase), prérequis (liste
   courte), étapes (Steps, une action par étape, chaque étape vérifiable), puis
   « Aller plus loin » pour les cas avancés. Les sections de référence (schéma du
   manifeste, modes de développement…) passent en tableaux.
3. Vérifier chaque commande, variable d'environnement, chemin et nom d'opération
   GraphQL dans le dépôt (package.json, src/lib/api/, config/schema/, scripts/).
4. Couper les blocs de code au strict nécessaire, avec une légende (nom de fichier).
5. Liens vers les pages de composants et de features concernées.
6. Le site est servi par `npm run dev`, la doc par `npm run dev:docs` (prompt 2b,
   révisé) : chaque étape qui fait « voir le résultat » indique `npm run dev` et l'URL
   à ouvrir. Le tutoriel pages-from-json présente aussi les pages de type `content`
   (texte en Markdown/MDX, `source` relatif à config/content/).
Respecter la charte §11.

Vérifications : §12 de l'architecture. Contrôle visuel des deux pages, clair et sombre,
en 1440 px et 768 px. Dérouler pour de vrai les étapes de pages-from-json sur le site
(`npm run dev`), puis annuler les modifications de test.
```

---

## Prompt 15 — Tutoriels : template, internationalisation, recherche

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | high | non | `docs(tutorials): rewrite start-from-template, internationalization and search bar tutorials` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §2, §3, §7, §11 et §12), puis
CLAUDE.md, puis la page de référence docs/content/fr/tutorials/graphql-api.mdx réécrite
au prompt 14. Ne commite pas. Termine par un résumé, le résultat des vérifications et le
message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : réécrire les trois derniers tutoriels sur le même modèle que le prompt 14.

Pages :
- /fr/tutorials/start-from-template, « Créer son dashboard à partir du template » :
  les deux surfaces du dépôt template (`npm run dev` pour le site, `npm run dev:docs`
  pour la doc), puis l'éjection telle que le prompt 2b l'a implémentée, en un seul mode :
  site vierge sur manifeste minimal, doc du template retirée, texte propre au projet
  rédigé en pages `content`. Ce qu'on ne peut pas défaire sans git, checklist avant
  publication. Décrire le comportement réel de scripts/eject.js, lu dans son code.
- /fr/tutorials/internationalization, « Traduire l'interface et ajouter une langue » :
  mettre à jour la partie « Ce qui reste monolingue » (la doc est maintenant bilingue,
  §3), décrire comment ajouter une langue à la doc (`_meta.json`, repli, parité).
- /fr/tutorials/search-bar, « Configurer la barre de recherche ».

Mêmes règles que le prompt 14 (structure de tutoriel, vérification dans le dépôt,
blocs de code courts, charte §11).

Vérifications : §12 de l'architecture (`node scripts/eject.js --dry-run` compris). Contrôle visuel des trois pages, clair et sombre.
```

---

## Prompt 16 — Traduction : Présentation, Introduction, Design system, Pages

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | medium | non | `docs(en): translate overview, introduction, design system and pages sections` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §3, §11 et §12), puis
CLAUDE.md. Ne commite pas. Termine par un résumé, le résultat des vérifications et le
message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : créer la version anglaise des pages suivantes, dans docs/content/en/ avec les
mêmes noms de fichiers que docs/content/fr/ : index.mdx, introduction/*,
design-system/*, pages/*.

Règles :
1. Traduire le sens, pas les mots (§11.4). Appliquer la charte en anglais : phrases
   courtes, voix active, sentence case, glossaire §11.3.
2. Frontmatter : title et description traduits. order, registryItem et layout
   identiques au français.
3. Ne pas traduire : code, identifiants, noms de props, commandes, chemins, noms
   d'exemples de registry (D7). Les commentaires dans les blocs de code d'illustration
   (pas les fichiers d'exemple) passent en anglais.
4. Les ancres changent avec les titres : les liens internes avec ancre doivent viser les
   titres anglais. Le contrôle de liens de build-docs-index le vérifie.
5. Les libellés passés en props aux primitives (UseCase title, Behavior title, CardLink,
   textes d'usage des planches du design system) sont traduits dans la page anglaise.
6. Si une phrase française enfreint la charte, la corriger aussi en français et le
   signaler dans le résumé.

Vérifications : §12 de l'architecture. `npm run build:docs-index` ne signale plus de
repli pour ces sections. Contrôle visuel en anglais de chaque page traduite, et passage
fr ↔ en par le sélecteur sur trois pages avec ancre.
```

---

## Prompt 17 — Traduction : Composants, Features

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | medium | non | `docs(en): translate components and features sections` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §3, §8, §11 et §12), puis
CLAUDE.md, puis une page déjà traduite au prompt 16 (docs/content/en/introduction/
installation.mdx) comme référence de ton. Ne commite pas. Termine par un résumé, le
résultat des vérifications et le message de commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : créer la version anglaise de docs/content/fr/components/* et
docs/content/fr/features/*, avec les règles du prompt 16.

En plus :
1. Vérifier que chaque playground a des libellés `en` complets (controls, hint, valeurs
   textuelles par défaut). Compléter ceux qui manquent.
2. Les titres de section du gabarit sont fixés : Preview, Key behaviors, Common uses,
   API.
3. Les titres d'exemples affichés par ComponentPreview viennent de registry.json et
   restent en français (D7) : si un UseCase anglais en affiche un, lui passer un titre
   anglais par prop.

Vérifications : §12 de l'architecture. `npm run build:docs-index` ne signale plus de
repli pour ces sections. Contrôle visuel en anglais de chaque page, avec un playground
manipulé.
```

---

## Prompt 18 — Traduction : Tutoriels

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | medium | non | `docs(en): translate tutorials` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier (surtout §3, §11 et §12), puis
CLAUDE.md, puis docs/content/en/introduction/installation.mdx comme référence de ton.
Ne commite pas. Termine par un résumé, le résultat des vérifications et le message de
commit proposé dans DOCS_REFONTE_PROMPTS.md.

Objectif : créer la version anglaise de docs/content/fr/tutorials/*, avec les règles du
prompt 16. Titres anglais :
- start-from-template : « Create your dashboard from the template »
- pages-from-json : « Add pages from the JSON manifest »
- graphql-api : « Connect the dashboard to your GraphQL API »
- internationalization : « Translate the interface and add a language »
- search-bar : « Configure the search bar »

Les sorties de commandes et messages d'erreur cités restent tels que les outils les
affichent.

Vérifications : §12 de l'architecture. `npm run build:docs-index` ne signale plus aucun
repli. Contrôle visuel en anglais des cinq pages.
```

---

## Prompt 19 — Finalisation

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | high | non | `chore(docs): enforce translation parity and link checks, refresh e2e and repository pointers` |

```text
Lis d'abord DOCS_REFONTE_ARCHITECTURE.md en entier, puis CLAUDE.md. Ne commite pas.
Termine par un résumé, le résultat des vérifications et le message de commit proposé
dans DOCS_REFONTE_PROMPTS.md.

Objectif : verrouiller la refonte.

1. `verify` appelle `build:docs-index -- --strict` : parité fr/en et liens internes
   bloquants. Corriger tout ce qui échoue.
2. Relecture transverse avec la charte §11 : chercher dans docs/content/ les
   points-virgules (`grep -rn ";" docs/content --include=*.mdx`, en ignorant les blocs de
   code), les phrases de plus de 35 mots, les mentions de lots internes
   (`P[0-9]\.\|§[0-9]\|TEMPLATIZATION\|docs-internal`), les termes hors glossaire
   (« guide », « block », « fondations »). Corriger.
3. Vérifier que chaque page de Composants et Features suit l'ordre de §8.1 et que
   chaque item de §8.3 a sa page.
4. Pointeurs du dépôt : CLAUDE.md (section src/i18n/ et chemins de la doc), README.md,
   CONTRIBUTING.md, DESIGN_SYSTEM.md, docs-internal/ s'il pointe vers des pages
   supprimées, AGENTS.md si concerné. Supprimer docs/content/_TEMPLATE.component.mdx
   s'il fait doublon avec CONTRIBUTING.md, sinon le référencer depuis CONTRIBUTING.md.
5. CHANGELOG : une entrée qui résume la refonte (Added, Changed, Removed), avec la liste
   des chemins supprimés et leur remplaçant (§2.1).
6. e2e : `npm run test:e2e`. Mettre à jour les captures de référence dont l'écart est
   voulu, et lister chaque capture mise à jour dans le résumé.
7. `npm run build` (les deux surfaces) puis `npm run build:docs` (export statique avec
   basePath) : vérifier dans out/ que /, /fr, /en et une page profonde par section
   existent, et que les liens et polices fonctionnent sous le sous-chemin de
   déploiement. Vérifier que la sortie de la doc ne contient aucune page du site, et
   inversement.
8. `node scripts/eject.js --dry-run`, puis une éjection réelle sur une copie hors de
   l'arbre de travail, suivie de `npm run verify` et `npm run build`.

Vérifications : §12 de l'architecture au complet.
```
