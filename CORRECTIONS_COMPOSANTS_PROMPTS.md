# Corrections des composants avant la traduction — prompts d'exécution

Architecture de référence :
[CORRECTIONS_COMPOSANTS_ARCHITECTURE.md](./CORRECTIONS_COMPOSANTS_ARCHITECTURE.md). Son
§0 donne le verdict de chaque anomalie relevée.

Chaque prompt se lance **dans une session neuve**, dans le dépôt
`dashboard-template-frontend` (le seul concerné). Relisez le diff et commitez entre deux
prompts : aucune session ne commite. Une fois le prompt 15 commité, reprenez
[DOCS_REFONTE_PROMPTS.md](./DOCS_REFONTE_PROMPTS.md) au prompt 16.

## Mode d'emploi

### Tableau de bord

| # | Sujet | Anomalies | Modèle | Effort | Plan mode | Dépôt |
|---|---|---|---|---|---|---|
| 1 | Test de la heatmap, sommaire de la doc | A1, A2 | Sonnet 5.5 | medium | non | dashboard-template-frontend |
| 2 | ConstraintField : plage vide, message « Hors de » | A4, A5 | Opus 5.5 | high | non | dashboard-template-frontend |
| 3 | CalendarMonth : Début/Fin, bornes et focus | A6, A7 | Sonnet 5.5 | high | non | dashboard-template-frontend |
| 4 | SelectMenu : Tab, chargement, erreur, nom accessible | A8, A9, A10 | Opus 5.5 | high | non | dashboard-template-frontend |
| 5 | Primitives : Tooltip, ChannelLegend, ToolbarButton, LinkCard, VisuallyHidden, SkipLink | A11 à A14 | Sonnet 5.5 | medium | non | dashboard-template-frontend |
| 6 | Items installés seuls : SizeLegend, SunMoonIcon, theme, footer, logo du header | A15 à A20 | Opus 5.5 | high | non | dashboard-template-frontend |
| 7 | Garde-fou du registry (facultatif, recommandé) | famille A15-A18 | Opus 5.5 | high | **oui** | dashboard-template-frontend |
| 8 | Libellés : compteur de Table, trois textes des filtres, libellés de ConstraintField et de SelectMenu sur le site | A21, A22, A24, A25 | Sonnet 5.5 | medium | non | dashboard-template-frontend |
| 9 | MultiCriterionMenu : `lockedVariables` avant les métadonnées | A23 | Opus 5.5 | high | **oui** | dashboard-template-frontend |
| 10 | Icônes peintes en `currentColor`, `nav-base.scss` rendu au header | A28, A29 | Sonnet 5.5 | high | non | dashboard-template-frontend |
| 11 | Items installables sans `src/i18n/` : vider `KNOWN_GAPS`, inventaire de `src/i18n/` | A26 | Opus 5.5 | high | **oui** | dashboard-template-frontend |
| 12 | Retirer la liste d'exceptions de `check:registry` | A26 | Sonnet 5.5 | medium | non | dashboard-template-frontend |
| 13 | Messages d'erreur et d'avertissement en anglais | A27 | Sonnet 5.5 | medium | non | dashboard-template-frontend |
| 14 | Exemples et playgrounds dans la langue de la doc | — | Opus 5.5 | high | **oui** | dashboard-template-frontend |
| 15 | Devise : une donnée, pas une convention de langue | — | Sonnet 5.5 | high | non | dashboard-template-frontend |

A3 (PropsTable) est déjà corrigé : aucun prompt.

Ordre : 1 → 2 → … → 15, sans parallélisme. Les prompts 2, 4, 6 et 8 modifient tous les
dictionnaires, `registry/registry.json` ou `CHANGELOG.md`. Le prompt 7 peut être sauté.
Dans ce cas, le prompt 6 reste suffisant pour les anomalies relevées, et les prompts 10 à
12, qui reprennent ce que le garde-fou du prompt 7 a trouvé, sont sans objet.

Le prompt 10 finit ce que le prompt 7 a seulement contourné par des replis : les variantes
de couleur des icônes et la place de `nav-base.scss`. Les prompts 11 et 12 passent après 8
et 9 : ces deux prompts modifient `Table.jsx` et `IndicatorExplorer.jsx`, que le prompt 11
retouche aussi. Le prompt 11 part ainsi de leur version finale. Le prompt 12 ne se lance
que si le prompt 11 a vidé `KNOWN_GAPS`. Le prompt 13 est indépendant ; il passe après
les prompts 1 à 12 pour traduire aussi leurs messages. Les prompts 14 et 15 suivent le
passage des composants au repli anglais (commit `e24b1e1`) et écrivent leurs messages
directement en anglais. Le prompt 14 passe avant la traduction de la doc
(DOCS_REFONTE_PROMPTS.md, prompts 16 à 18) : les pages anglaises montreront alors des
aperçus en anglais.

### Choix du modèle

- **Opus 5.5** quand la correction touche un mécanisme subtil ou des appelants nombreux :
  interaction de la piste et de la validation (2), sémantique ARIA d'un combobox partagé
  par six appelants (4), cascade CSS entre items du registry et rendu serveur du `<head>`
  (6), heuristiques d'un script d'analyse (7), état dérivé pendant le rendu (9),
  découpage d'une couche d'application en partie distribuable sans changer le rendu (11),
  convention d'API de 107 exemples installables et du rendu des playgrounds (14).
- **Sonnet 5.5** quand la solution est entièrement décrite et le périmètre étroit (1, 3,
  5, 8, 10, 12, 13, 15).
- **Haiku 5.5** n'est conseillé pour aucune session. Même les plus petites demandent de
  lancer des tests e2e et de juger une capture (1), ou de suivre la convention de
  libellés sur plusieurs fichiers (5, 8).

### Plan mode

Activé pour 7 (le script crée une règle que `verify` imposera ensuite), 9 (l'état du
menu se réinitialise à plusieurs endroits, et une mauvaise signature viderait les cartes
de l'utilisateur), 11 (l'emplacement des conventions de format et la langue par défaut
des composants engagent l'API publique de plusieurs items) et 14 (la signature des
exemples est le code que la CLI installe). Relisez le plan avant de l'accepter. Ailleurs, l'architecture fixe
déjà la conception.

### Actions manuelles

- **Avant chaque prompt** : la doc tourne dans un PowerShell sur `http://localhost:3001`
  (`npm run dev:docs`), comme pour la refonte.
- **Entre deux prompts** : relire le diff, puis commiter avec le message proposé.
- **Après le prompt 1** : ouvrir les deux captures régénérées
  (`e2e/docs/edge-cases.spec.ts-snapshots/chart-heatmap-legend-*.png`) et vérifier
  qu'elles montrent les cellules colorées.
- **Après le prompt 6** : redémarrer `npm run dev:docs` (le `<head>` du layout racine
  change), puis recharger une page en thème sombre pour vérifier l'absence de flash
  clair.
- **Après le prompt 7** : si la session a ajouté une étape à
  `.github/workflows/verify.yml`, elle s'exécutera au prochain push. Rien à configurer
  sur GitHub.
- **Aucune action GitHub n'est nécessaire** entre les prompts. Les captures de référence
  sont propres à Windows (`*-win32.png`) : la CI Ubuntu ne les compare pas.

---

## Prompt 1 — Test de la heatmap et sommaire de la doc

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | medium | non | `test(e2e): wait for heatmap cells before the snapshot; strip inline markdown from TOC entries` |

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md en entier (surtout §0, §2.1, §2.2 et
§3), puis CLAUDE.md. Ne commite pas. Termine par un résumé, le résultat des vérifications
et le message de commit proposé dans CORRECTIONS_COMPOSANTS_PROMPTS.md.

Partie A — Test de la heatmap.

Constat (vérifié, ne pas re-déduire) :
- e2e/docs/edge-cases.spec.ts, describe « Chart — heatmap, deux layouts de légende » :
  le test attend un <svg> visible, document.fonts.ready et deux frames, puis capture avec
  maxDiffPixelRatio: 0.2.
- Les deux références (chart-heatmap-legend-etroit-docs-win32.png et
  chart-heatmap-legend-large-docs-win32.png) montrent une grille SANS cellule.
- Dans le navigateur, sur /fr/features/chart, l'aperçu « Heatmap » rend 120 <rect
  class="chart-marks-heatmap-cell"> avec un fill inline. Les cellules n'ont pas besoin de
  CSS pour leur couleur. Le défaut est donc dans le test, pas dans le graphique.

À faire :
1. Avant la capture, attendre les cellules dans le cadre : 120 éléments
  `.chart-marks-heatmap-cell` (10 pays × 12 mois, cf. registry/examples/chart-heatmap.jsx
  et makeHeatmapData), avec un fill non vide. Puis attendre que la légende séquentielle
  ait sa mise en page (un état observable de SequentialLegend, pas un délai). Garder
  fonts.ready et les deux frames.
2. Régénérer les deux références (`npx playwright test e2e/docs/edge-cases.spec.ts
  --update-snapshots -g heatmap`). Ouvrir les deux PNG et vérifier qu'ils montrent les
  cellules colorées et la légende stylée.
3. Réduire maxDiffPixelRatio. Viser 0,02 (défaut du projet). Valider avec la suite docs
  complète en parallèle, répétée : `npx playwright test --project=docs --repeat-each=3`.
  Garder la plus petite valeur qui passe à chaque fois, et réécrire le commentaire de
  tolérance pour qu'il décrive l'état actuel.
4. Chercher dans e2e/ les autres captures de graphiques ou de globe qui n'attendent que
  le <svg> ou le <canvas>. Leur appliquer la même règle (attendre les marques), sans
  toucher à celles qui attendent déjà un état observable. Lister ce qui a changé.

Partie B — Sommaire.

Constat : scripts/lib/docsIndex.js, extractHeadings, pousse `text: match[2]` brut. Un
titre « ### Le champ `fields` » afficherait les accents graves dans DocsToc. Aucun titre
actuel n'en contient, mais la traduction peut en introduire.

À faire :
1. Dans extractHeadings, calculer `text` sans la syntaxe Markdown en ligne : code
  (`x` → x), emphase (**x**, *x*, _x_), liens ([x](url) → x). L'`id` reste
  `slugify` du texte d'origine : vérifier qu'il est identique à celui que pose
  src/mdx-components.jsx (toText des children rendus), titres avec code compris.
2. Même traitement pour les `title` de <UseCase>.
3. Tests unitaires de extractHeadings (créer le fichier de test à côté si absent) : code,
  emphase, lien, et égalité de l'id avec le rendu.

Vérifications : §3 de l'architecture, plus `npx playwright test e2e/docs/edge-cases.spec.ts`
lancé trois fois de suite.
```

---

## Prompt 2 — ConstraintField : plage vide et message « Hors de »

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | non | `fix(constraint-field): keep the untouched bound at the track end on first move; translatable out-of-bounds message` |

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md en entier (surtout §1, §2.3 et §3),
puis CLAUDE.md. Ne commite pas. Termine par un résumé, le résultat des vérifications et
le message de commit proposé dans CORRECTIONS_COMPOSANTS_PROMPTS.md.

Fichier principal : src/components/filter/ConstraintField/ConstraintField.jsx.

Constat (vérifié, ne pas re-déduire) :
- applyThumb (l. 315-331), en plage : si l'autre borne n'est pas finie, writePair reçoit
  deux fois la même valeur (`writePair(nv, nv)`). Sur une plage vide, le premier
  mouvement d'une poignée donne donc la même valeur aux deux bornes. Les poignées sont
  pourtant dessinées à 0 % et 100 % (positions de repli dans le rendu).
- En plage de dates, dateRangeParts renvoie null dès qu'une partie manque : lowN et highN
  valent NaN ensemble, même défaut.
- handleRailPointer compare `Math.abs(v - lowN)` et `Math.abs(v - highN)` : avec NaN, le
  choix de poignée est arbitraire.
- handleThumbKey utilise déjà les extrémités de la piste comme base : bon modèle.
- « Hors de ${boundLabel} » est écrit en dur aux l. 436, 441 et 453. boundLabel affiche
  les nombres bruts (`${minN} – ${maxN}`), sans intlLocale.

À faire :
1. Une seule fonction donne les positions « effectives » des deux bornes : valeur saisie
  si finie, sinon trackMinN (basse) ou trackMaxN (haute). Elle sert au rendu des
  poignées, au clic sur le rail, au clavier et à applyThumb. Supprimer les replis
  dupliqués.
2. applyThumb en plage : la borne non touchée garde sa position effective. Le premier
  mouvement émet une plage complète, valide au sens de validFor. Même chose en plage de
  dates.
3. Ne pas changer le comportement quand trackScope élargit ou réduit la piste (la valeur
  courante reste contenue, cf. trackBounds). Vérifier le cas où une seule borne est
  saisie au clavier puis la poignée de l'autre est déplacée.
4. Nouveau libellé `outOfBounds: 'Hors de {range}'` dans DEFAULT_LABELS, via
  interpolate. `{range}` : nombres formatés avec Intl.NumberFormat(intlLocale), dates
  avec formatDate et dateOrder (comme aujourd'hui). Ajouter la clé aux dictionnaires fr
  et en (namespace constraintField). `npm run check:i18n -- --strict`.
5. Tests (ConstraintField.test.jsx) : plage numérique vide, flèche droite sur la poignée
  basse → `{ min: <min+pas>, max: <max> }` ; même chose pour la poignée haute ; plage de
  dates vide ; message hors bornes en anglais avec un séparateur de milliers anglais.
6. docs/content/fr/components/constraint-field.mdx : si la page décrit le comportement
  d'une plage vide, l'aligner. Sinon, une phrase dans le Behavior des poignées.
7. CHANGELOG [Unreleased] › Fixed. `npm run build:registry` et `npm run build:props`.

Vérifications : §3 de l'architecture. Contrôle visuel sur /fr/components/constraint-field,
exemples « plage » et « plage de dates » : premier glissement de chaque poignée, en
partant d'un champ vide.
```

---

## Prompt 3 — CalendarMonth : Début/Fin, bornes et focus

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | high | non | `fix(calendar-month): honour firstDayOfWeek for Home/End and keep a focusable day within min/max` |

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md en entier (surtout §1, §2.4 et §3),
puis CLAUDE.md. Ne commite pas. Termine par un résumé, le résultat des vérifications et
le message de commit proposé dans CORRECTIONS_COMPOSANTS_PROMPTS.md.

Fichier principal : src/components/filter/CalendarMonth/CalendarMonth.jsx. Lire aussi
son appelant dans src/components/filter/TypeAwareInput/ (qui pilote month/year, navLeft,
navRight et l'affichage de deux mois en plage).

Constat (vérifié, ne pas re-déduire) :
- handleGridKeyDown : `weekday = new Date(year, month, tabbableDay).getDay()`, puis
  Home → `tabbableDay - weekday`, End → `tabbableDay + (6 - weekday)`. Avec
  firstDayOfWeek = 1 (défaut), Début va au dimanche précédent et Fin au samedi.
  buildWeeks, lui, applique bien le décalage.
- Un jour hors [minDate, maxDate] est rendu en <span aria-hidden>, sans bouton. Le
  roving tabindex (`cell.d === tabbableDay`) peut donc ne viser aucun bouton : après
  Page suivante au-delà de maxDate, le focus est perdu et plus aucun jour n'est
  atteignable par Tab.
- Rien n'empêche d'afficher un mois entièrement hors bornes : boutons précédent/suivant,
  PageUp/PageDown, flèches, sélecteur de mois.

À faire :
1. Home/End : colonne = (getDay() - firstDayOfWeek + 7) % 7. Toujours bornés au mois
  affiché.
2. Calculer le premier et le dernier jour sélectionnables du mois affiché. tabbableDay
  est ramené dans cet intervalle. Si le mois n'en a aucun, il ne doit pas pouvoir être
  affiché (point 3). Si le parent l'impose malgré tout, la grille reste atteignable :
  documenter le choix dans la docstring.
3. Navigation bornée :
   - boutons mois précédent/suivant `disabled` quand le mois cible est entièrement hors
     bornes (garder l'élément, ne pas le masquer) ;
   - PageUp/PageDown et flèches : sans effet quand la cible est hors bornes (le focus
     reste sur le jour courant). Une flèche qui atteint un jour hors bornes dans le mois
     courant ne bouge pas ;
   - options du sélecteur de mois hors bornes `disabled`.
4. Vérifier que l'affichage double (plage) reste cohérent : le second mois suit le
  premier.
5. Tests Vitest avec user-event (créer CalendarMonth.test.jsx) : Home/End avec
  firstDayOfWeek 0 et 1 ; PageDown au mois de maxDate → focus conservé, toujours un
  bouton tabIndex=0 ; Tab depuis l'extérieur atteint un jour ; bouton suivant désactivé.
6. Page qui documente le calendrier (chercher calendar-month-basic dans docs/content/fr) :
  ajouter le comportement aux bornes s'il n'y figure pas.
7. CHANGELOG [Unreleased] › Fixed. `npm run build:registry`.

Vérifications : §3 de l'architecture. Contrôle au clavier dans le navigateur sur
l'exemple constraint-field-date-range (bornes connues) : Tab, flèches, Page suivante
jusqu'à maxDate, Début/Fin.
```

---

## Prompt 4 — SelectMenu : Tab, chargement, erreur, nom accessible

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | non | `fix(select-menu): close on focus out, show loading and error states, defer to an external label` |

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md en entier (surtout §1, §2.5 et §3),
puis CLAUDE.md. Ne commite pas. Termine par un résumé, le résultat des vérifications et
le message de commit proposé dans CORRECTIONS_COMPOSANTS_PROMPTS.md.

Fichier principal : src/components/filter/SelectMenu/SelectMenu.jsx. Appelants :
CriterionMenu.jsx (2), CriterionMenu/ValueField/ValueField.jsx (2),
MultiCriterionMenu/Connector/Connector.jsx, page-templates/components/IndicatorExplorer/
IndicatorExplorer.jsx.

Constat (vérifié, ne pas re-déduire) :
- La liste se ferme au mousedown extérieur, à Échap et à la sélection simple. Tab laisse
  la liste ouverte. Elle est portalée sur document.body (dropdownRef). Les options ne
  prennent jamais le focus (aria-activedescendant sur l'input).
- useSelectOptions renvoie `loading` et `error`, non lus. Pendant le chargement, la liste
  affiche « Aucun résultat ». En mode `options` statique, le hook est désactivé.
- L'input porte toujours `aria-label` (« Filtrer {field} » ou « Filtrer les options »).
  Il prime sur un <label htmlFor={id}> externe.

À faire :
1. Fermeture : la liste se ferme quand le focus quitte le composant (Tab, Maj+Tab,
  focus déplacé par script). Tester le relatedTarget contre containerRef ET dropdownRef.
  Tab ne doit pas être empêché. Le clic dans la liste ne doit pas la fermer avant la
  sélection (attention à l'ordre mousedown / blur / click).
2. États :
   - chargement : ligne `labels.loading` (« Chargement… ») et aria-busy="true" sur le
     listbox ;
   - erreur : ligne `labels.loadError` (« Impossible de charger les options. ») ;
   - « Aucun résultat » seulement hors chargement et hors erreur, avec la liste vide ;
   - pendant une recherche, SWR garde les options précédentes : les afficher, avec
     aria-busy, plutôt que les remplacer par « Chargement… ».
   Nouvelles props `loading` (boolean) et `error` (Error|boolean) pour le mode `options`
   statique. Elles s'ajoutent à l'état du hook en mode API.
3. Nom accessible, priorité : prop `aria-labelledby`, prop `aria-label`, aucun aria-label
  quand `id` est fourni, libellé par défaut sinon. Docstring à jour.
4. Appelants : chacun doit garder un nom accessible. Ceux qui passent un `id` sans
  <label htmlFor> passent un `aria-label`. CriterionMenu passe `loading` et `error` du
  chargement des variables. Vérifier dans l'arbre d'accessibilité (Playwright
  browser_snapshot) sur les pages CriterionMenu, MultiCriterionMenu et SelectMenu.
5. Libellés : ajouter loading et loadError aux dictionnaires fr et en (namespace
  selectMenu). `npm run check:i18n -- --strict`.
6. Tests (SelectMenu.test.jsx, user-event) : Tab ferme ; Maj+Tab ferme ; clic sur une
  option sélectionne ; état chargement, état erreur, « Aucun résultat » ; <label
  htmlFor> externe donne le nom accessible (getByLabelText) ; aria-label explicite.
7. docs/content/fr/components/select-menu.mdx : Behaviors chargement/erreur et nom
  accessible ; un exemple de registry « select-menu-states » seulement si la page n'a
  aucun moyen de montrer les états (sinon, ne rien ajouter).
8. CHANGELOG [Unreleased] › Added (props loading, error) et Fixed.
  `npm run build:registry` et `npm run build:props`.

Vérifications : §3 de l'architecture, plus `npm run test:e2e`. Contrôle au clavier sur
/fr/components/select-menu et /fr/features/criterion-menu : ouvrir, Tab, Maj+Tab.
```

---

## Prompt 5 — Primitives : composition des props et focus clavier

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | medium | non | `fix(a11y): compose caller props and react to keyboard focus in tooltip, legends, toolbar, link card and skip link` |

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md en entier (surtout §1.2, §1.5 et
§3), puis CLAUDE.md. Ne commite pas. Termine par un résumé, le résultat des
vérifications et le message de commit proposé dans CORRECTIONS_COMPOSANTS_PROMPTS.md.

Constat (vérifié, ne pas re-déduire) et correction attendue :
1. src/components/filter/Tooltip/Tooltip.jsx:50 : `cloneElement(children,
  { 'aria-describedby': tooltipId })` écrase celui de l'enfant. Concaténer
  (`[existant, tooltipId].filter(Boolean).join(' ')`).
2. src/components/legend/ChannelLegend/ChannelLegend.jsx:45-49 : le <button> appelle
  onHover à l'entrée et à la sortie de la souris seulement. Ajouter onFocus /
  onBlur, avec la même sémantique. Vérifier que les consommateurs (légende du Chart,
  du Globe) mettent bien la série en avant au focus.
3. src/components/toolbar/ToolbarButton/ : l'infobulle .toolbar-tooltip ne s'affiche
  qu'à `.toolbar-btn:hover` (scss l. 102). L'afficher aussi à `:focus-visible`.
  Vérifier que `label` sert bien de nom accessible et que l'infobulle n'est pas lue
  deux fois (aria-hidden sur l'infobulle si le bouton a déjà aria-label).
4. src/components/ui/LinkCard/LinkCard.js:31 : `alt={title}` alors que le titre est
  déjà dans le lien. Image décorative par défaut : `alt=""`. Ajouter une prop facultative
  `imageAlt` pour une image informative. Vérifier LinkCardsSection et les exemples.
5. src/components/common/VisuallyHidden/VisuallyHidden.jsx : `{...props}` après
  `className="visually-hidden"`. Concaténer la className de l'appelant.
6. src/components/common/SkipLink/SkipLink.jsx : `{...props}` après `onClick={handleClick}`.
  Appeler l'onClick de l'appelant, puis handleClick sauf si event.defaultPrevented.
7. Chercher le même motif ailleurs dans src/components/ : `{...props}` ou `{...rest}`
  étalé après une className, un gestionnaire ou un attribut ARIA calculé. Corriger les
  cas trouvés, et les lister dans le résumé.

Pour chaque point, un test Vitest (créer le fichier s'il manque). Mettre à jour la page
française concernée (tooltip.mdx, legends.mdx, toolbar.mdx, link-cards.mdx,
accessibility-primitives.mdx) seulement si elle décrit un comportement qui change, ou
pour documenter `imageAlt`. CHANGELOG [Unreleased] › Fixed (et Added pour imageAlt).
`npm run build:registry` et `npm run build:props`.

Vérifications : §3 de l'architecture. Au clavier dans le navigateur : légende du Chart
(/fr/features/chart, exemple avec hue), barre d'outils du Chart, Tooltip
(/fr/components/tooltip).
```

---

## Prompt 6 — Items installés seuls

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | non | `fix(registry): make size-legend, icons and theme self-contained, ship the theme init script, fix footer copy and header logo shrink` |

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md en entier (surtout §1.3, §2.6, §2.7
et §3), puis CLAUDE.md, puis l'en-tête de scripts/build-registry.js (champs éditoriaux
préservés). Ne commite pas. Termine par un résumé, le résultat des vérifications et le
message de commit proposé dans CORRECTIONS_COMPOSANTS_PROMPTS.md.

Constat (vérifié, ne pas re-déduire) et correction attendue :

1. SizeLegend (A15). src/components/legend/SizeLegend/SizeLegend.jsx:75 utilise
  className="sr-only", définie dans styles/globals/accessibility.scss (unité styles-app,
  non distribuée). Remplacer par une classe du composant qui applique le mixin
  visually-hidden de src/styles/utils/visually-hidden.scss. Même traitement pour les
  règles globales `.sr-only` de ThemeToggleButton.scss (l. 107) et de
  TopbarToggleButton.scss (l. 67) : classe propre au composant + mixin, plus de règle
  `.sr-only` émise par un composant. Chercher les autres usages de `sr-only` dans les
  fichiers distribués (`grep -rn "sr-only" src --include=*.jsx --include=*.js`) et les
  traiter de même. styles-app garde sa classe `.sr-only` pour l'application.

2. SunMoonIcon (A16). SunMoonIcon.scss lit --theme-toggle-icon et
  --theme-toggle-icon-hover (feature theme) et cible le parent `.theme-toggle`. L'item
  icons ne dépend pas de theme. Faire peindre l'icône en currentColor (fill du soleil,
  stroke des rayons) et supprimer les sélecteurs `.theme-toggle`. ThemeToggleButton et
  PreviewFrame (src/features/docs/) posent `color` sur le bouton, au repos et au
  survol/focus. Garder --sun-moon-progress et ses tokens dans l'item icons. Contrôle
  visuel du bouton de thème du header ET de celui des cadres d'aperçu, clair et sombre,
  survol compris.

3. Script d'initialisation du thème (A17). Il est en dur dans src/app/layout.tsx
  (`themeInitScript`, l. 103-112). La description de l'item theme promet un « script
  anti-clignotement » ; la page docs/content/fr/features/theme-toggle.mdx (l. 74-94)
  le fait copier et dit que l'item ne l'installe pas.
  - Créer dans la feature theme un module qui construit le script à partir de
    THEME_STORAGE_KEY (src/features/theme/utils/themeStore.js), et un composant serveur
    ThemeInitScript qui rend le <script>. Exporter depuis l'index de la feature si elle
    en a un.
  - layout.tsx l'importe à la place du littéral. Le comportement reste identique (même
    script, même position dans <head>, suppressHydrationWarning inchangé).
  - Ajouter les fichiers à l'item theme (build:registry). Vérifier que
    `node scripts/eject.js --dry-run` ne casse pas l'import.
  - theme-toggle.mdx : remplacer le bloc à copier par l'import du composant.
  - e2e/docs/theme-hydration.spec.ts doit passer sans modification.

4. Taille du bouton de thème (A18). ThemeToggleButton/_tokens.scss l. 11 :
  `--theme-toggle-size: calc(var(--header-control-size) - 0.5rem)`, token défini par la
  feature header seulement. L'item theme définit sa propre taille avec des tokens de
  typography.scss. La feature header (qui dépend de theme) la surcharge dans
  src/features/header/_tokens.scss à partir de --header-control-size, pour garder
  l'alignement actuel. Aucune différence visuelle dans le header : vérifier aux trois
  points de rupture.

5. Descriptions éditoriales (A17, A19), dans registry/registry.json :
  - theme : décrire ce que l'item installe, script d'initialisation compris ;
  - footer : le Footer n'a pas de colonnes de liens. Décrire ce qu'il affiche
    réellement (lire Footer.js et sa docstring).
  Puis `npm run build:registry` (public/r/ suit).

6. Logo du header (A20). Header.scss : `.logo { height: var(--header-control-size);
  width: auto; }` dans `.left-container` en flex. En barre horizontale étroite, le logo
  tombe à une largeur nulle. Empêcher le logo et son lien de rétrécir ; c'est la
  navigation qui doit céder la place. Reproduire d'abord : exemple header-basic sur
  /fr/features/header, cadre réduit jusqu'à 360 px de large. Vérifier aussi le site
  (`npm run dev` sur le port 3000, arrêté en fin de session).

CHANGELOG [Unreleased] › Fixed (et Changed pour le déplacement du script).

Vérifications : §3 de l'architecture, plus `npm run test:e2e` et
`node scripts/eject.js --dry-run`.
```

---

## Prompt 7 — Garde-fou du registry (facultatif, recommandé)

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | **oui** | `chore(registry): check that every item defines the custom properties and classes it uses` |

Facultatif. Le prompt 6 corrige les cas relevés. Ce garde-fou empêche leur retour et en
trouvera probablement d'autres : comptez une session de taille moyenne.

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md en entier (surtout §1.3 et §3), puis
CLAUDE.md, puis scripts/check-palette-sync.js et scripts/check-fonts.js (style des
scripts de contrôle), puis scripts/build-registry.js. Ne commite pas. Termine par un
résumé, le résultat des vérifications et le message de commit proposé dans
CORRECTIONS_COMPOSANTS_PROMPTS.md.

Objectif : scripts/check-registry-closure.js (CommonJS, sans dépendance) vérifie, pour
chaque item de registry/registry.json de type composant, feature ou hook (pas les
exemples) :
1. Variables CSS : toute `var(--x)` SANS repli lue dans les .scss de l'item (et leurs
  @use relatifs) est déclarée (`--x:`) dans l'item ou dans la fermeture transitive de
  ses registryDependencies. Les variables posées en JavaScript (style={{ '--x': … }})
  ou par le composant lui-même comptent comme déclarées.
2. Classes globales : aucune className du JSX de l'item ne désigne une classe définie
  seulement dans un fichier non distribué (unité styles-app).
3. Imports : tout import @/… d'un fichier de l'item pointe vers un fichier de l'item ou
  de sa fermeture (build-registry le vérifie peut-être déjà : ne pas dupliquer).

Le plan doit trancher, avant d'écrire le code :
- comment résoudre les @use et @forward SCSS ;
- comment traiter les variables définies conditionnellement (sélecteurs [data-theme],
  media queries) : déclarées si présentes dans l'un des blocs ;
- la liste blanche minimale (variables fournies par le navigateur ou par l'hôte, comme
  les polices), et où elle vit ;
- le format des erreurs (item, fichier, ligne, variable, suggestion de dépendance). Les
  messages d'erreur et d'avertissement sont en anglais (§1.4) ; les commentaires restent
  en français ;
- le sort des défauts trouvés qu'une ligne ne corrige pas. Décision prise : une liste
  d'exceptions `KNOWN_GAPS` dans le script, chaque entrée nommée (règle, item, fichier,
  sujet, raison) et sans numéro de ligne. Une entrée qui ne correspond plus à aucun
  défaut fait échouer le script : la liste ne peut que rétrécir. Les prompts 11 et 12 la
  vident puis la retirent.

Ensuite :
- ajouter `check:registry` à package.json et à `verify`, et une étape au job principal de
  .github/workflows/verify.yml (il n'appelle pas `npm run verify`) ;
- corriger ce que le script trouve quand la correction tient en une ligne (ajouter une
  dépendance, un repli de token). Un module importé par un item mais rattaché à aucune
  unité de scripts/build-inventory.js se corrige en déclarant l'unité (une ligne dans
  UNIT_DEFINITIONS, puis build:inventory, build:registry -- --sync, titre et description
  du nouvel item). Mettre le reste dans KNOWN_GAPS et le lister dans le résumé, sans le
  corriger ;
- passer en anglais les messages d'erreur de scripts/check-fonts.js (pas ses
  commentaires) ;
- tests du script sur deux items fictifs (un valide, un invalide).

Vérifications : §3 de l'architecture, plus `npm run check:registry`.
```

---

## Prompt 8 — Libellés : compteur de Table et textes des filtres

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | medium | non | `fix(i18n): route the table row counter and remaining filter texts through labels` |

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md en entier (surtout §1.1 et §3), puis
CLAUDE.md, puis docs/content/fr/tutorials/internationalization.mdx. Ne commite pas.
Termine par un résumé, le résultat des vérifications et le message de commit proposé dans
CORRECTIONS_COMPOSANTS_PROMPTS.md.

Constat (vérifié, ne pas re-déduire) :
- src/features/table/components/Table.jsx:337-340 : « n lignes » et « n / total
  lignes » en dur, nombres non formatés. DEFAULT_LABELS a déjà
  `rowCount: { one: '{count} ligne', other: '{count} lignes' }` (l. 83).
- src/features/filter/components/CriterionMenu/CriterionCard/CriterionCard.jsx:70 :
  `{valid ? 'Valide' : 'Non valide'}`.
- src/features/filter/components/CriterionMenu/ValueField/ValueField.jsx:77 :
  « Choisir d'abord une variable ».
- src/features/filter/components/MultiCriterionMenu/MultiCriterionMenu.jsx:481 :
  « Nombre maximum de critères atteint ({maxCriteria}). »
- Le namespace `constraintField` des dictionnaires n'atteint jamais ConstraintField sur
  le site : IndicatorExplorer.jsx (l. 282) passe `labels={dictionary.filter}` à
  MultiCriterionMenu, et ValueField transmet ce même objet à ConstraintField
  (ValueField.jsx, l. 133 et 164). Le site anglais affiche donc « Hors de 0 – 10,000 »,
  « Doit être ≤ max », « Début après la fin », etc. Le namespace `calendar` est
  probablement dans le même cas pour le calendrier de TypeAwareInput : à vérifier.
- Même défaut pour le namespace `selectMenu` (A25). Dans CriterionMenu.jsx, les
  SelectMenu de la variable et de l'opération ne reçoivent aucun `labels` ; dans
  Connector.jsx (MultiCriterionMenu), le select du connecteur non plus ; ValueField passe
  au menu de valeurs les libellés de `filter`, sans clé de SelectMenu. Sur /en, ces
  menus affichent « Chargement… », « Aucun résultat », « Impossible de charger les
  options. », « Tout sélectionner », « Ouvrir la liste » / « Fermer la liste »,
  « Retirer {value} » et « Hors périmètre ». Les noms accessibles ne sont pas en cause :
  ils viennent des clés `variable`, `operation`, `value` et `connector` de `filter`.

À faire :
1. Table : compteur via pluralize et rowCount, plus une clé pour la forme filtrée
  (`{shown} / {count} lignes`, pluriel sur count). Nombres formatés selon la locale
  du composant (prop existante, ou intlLocaleFor côté appelant si Table n'en a pas :
  lire comment Table formate déjà ses cellules).
2. Filtres : clés `valid`, `invalid`, `chooseVariableFirst`, `maxCriteriaReached`
  (`{max}`), dans les DEFAULT_LABELS des composants qui les rendent et dans le namespace
  filter des dictionnaires. Vérifier que CriterionMenu et MultiCriterionMenu transmettent
  bien leurs labels jusqu'à CriterionCard et ValueField.
3. Acheminer les namespaces `constraintField` (et `calendar` si le constat se confirme)
  jusqu'à ConstraintField / TypeAwareInput, et `selectMenu` jusqu'aux quatre SelectMenu
  des filtres (variable, opération, valeur, connecteur), sur le site. Choisir le point de
  fusion le plus étroit (côté appelant, IndicatorExplorer, plutôt qu'un import de
  src/i18n/ dans un composant, interdit par §1.1), le même pour les trois namespaces, et
  vérifier que les clés de `filter` ne masquent pas celles de `constraintField` ou de
  `selectMenu` (ex. `valueLabel`, `placeholder`). Les placeholders propres aux filtres
  (`variablePlaceholder`, `valuePlaceholder`…) restent passés en prop `placeholder`.
4. Dictionnaires fr et en. `npm run check:i18n -- --strict`.
5. Balayage borné : chercher dans src/components/ et src/features/ (hors
  src/features/docs/) les autres textes visibles en français écrits en dur dans le JSX
  (texte entre balises, title, placeholder, aria-label). Corriger ceux des filtres et de
  la table. Lister les autres dans le résumé, sans les corriger.
6. Tests : Table en anglais (« 1 row », « 3 / 20 rows », séparateur anglais) ; les trois
  textes des filtres en anglais ; ConstraintField rendu par MultiCriterionMenu avec les
  libellés anglais du site affiche « Out of … » ; avec ces mêmes libellés, le menu des
  variables en chargement affiche « Loading… » et le menu de valeurs sans résultat
  « No results ».
7. CHANGELOG [Unreleased] › Fixed. `npm run build:registry`.

Vérifications : §3 de l'architecture. Contrôle visuel du site en anglais
(`npm run dev`, /en/…) sur une page avec table et filtres, puis arrêt du serveur :
saisir une valeur hors bornes dans un critère numérique et lire « Out of … », puis
ouvrir le menu de valeurs d'un critère catégoriel, chercher un texte absent et lire
« No results ».
```

---

## Prompt 9 — MultiCriterionMenu : `lockedVariables` avant les métadonnées

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | **oui** | `fix(multi-criterion-menu): complete locked cards when variable metadata arrives after mount` |

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md en entier (surtout §2.8 et §3), puis
CLAUDE.md. Ne commite pas. Termine par un résumé, le résultat des vérifications et le
message de commit proposé dans CORRECTIONS_COMPOSANTS_PROMPTS.md.

Fichier principal : src/features/filter/components/MultiCriterionMenu/MultiCriterionMenu.jsx.

Constat (vérifié, ne pas re-déduire) :
- makeLocked (l. 175) lit `variables` pour le type, le caractère catégoriel, les
  opérations et la valeur par défaut. buildCards l'appelle à l'initialisation de l'état.
- La reconstruction pendant le rendu ne se déclenche que sur lockSig (l. 297-304), qui
  ne contient que les identifiants des variables et des opérations figées. Quand les
  métadonnées arrivent après le montage, les cartes restent sans type ni opération.
- configSig (l. 385) mêle lockSig à d'autres déclencheurs de réinitialisation : lire
  ce qu'il réinitialise et ce qu'il émet avant de toucher à lockSig.
- registry/examples/multi-criterion-menu-locked-variables.jsx contourne avec
  `if (variables.length === 0) return null`. La page
  docs/content/fr/features/multi-criterion-menu.mdx (l. 176) demande de monter le menu
  après le chargement.

Le plan doit trancher :
- la signature qui détecte l'arrivée des métadonnées des variables figées, et pourquoi
  elle ne se déclenche ni à chaque rendu ni quand `variables` change d'identité sans
  changer de contenu ;
- ce qui est reconstruit : seulement les cartes figées encore sans type, ou toutes. Une
  valeur déjà saisie par l'utilisateur ne doit jamais être effacée ;
- l'effet sur onChange et sur configSig (une émission parasite au chargement est à
  éviter, ou à justifier) ;
- si CriterionMenu (prop lockedVariable) a le même défaut. Si oui, même correction.

Ensuite :
1. Implémenter selon le plan.
2. Tests : montage avec variables=[] puis rerender avec les métadonnées → cartes typées,
  opération figée respectée ; une valeur saisie survit à un rerender avec un nouveau
  tableau `variables` de même contenu ; lockedOperations respecté.
3. Retirer le `return null` de l'exemple et la mise en garde de la page. La page dit
  simplement que les cartes se complètent quand les métadonnées arrivent.
4. CHANGELOG [Unreleased] › Fixed. `npm run build:registry`.

Vérifications : §3 de l'architecture. Contrôle visuel sur
/fr/features/multi-criterion-menu, exemple « Fixer les colonnes d'un filtre », avec le
réseau ralenti (Playwright) pour voir les cartes se compléter.
```

---

## Prompt 10 — Icônes peintes en `currentColor`, `nav-base.scss` rendu au header

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | high | non | `fix(registry): paint icons with currentColor and move nav-base into the header item` |

Prérequis : prompt 7 commité.

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md en entier (surtout §1.3, §1.4 et §3),
puis CLAUDE.md, puis l'en-tête de scripts/check-registry-closure.js et
UNIT_DEFINITIONS / classifyFile de scripts/build-inventory.js. Ne commite pas. Termine par
un résumé, le résultat des vérifications et le message de commit proposé dans
CORRECTIONS_COMPOSANTS_PROMPTS.md.

Constat (vérifié, ne pas re-déduire) :

A28 — Variantes de couleur des icônes nommées d'après le header. Le prompt 7 leur a
seulement donné un repli vers un token global.
- SearchIcon.scss `&--search-bar` lit `--search-icon` ; ClearIcon.scss `&--search-bar` et
  son `&--hoverable:hover` lisent `--search-clear`, `--search-clear-hover` et
  `--search-clear-hover-bg`. Ce sont des tokens de SearchBar (feature header,
  SearchBar/_colors.scss). SearchIcon et ClearIcon n'ont pas de prop `variant` : ces
  modificateurs ne s'appliquent que si l'appelant passe la classe, et aucun appelant du
  dépôt ne le fait. SearchBar.scss colore déjà ses conteneurs : `color:
  hsl(var(--search-icon))` sur l'emplacement de la loupe, `--search-clear` et le survol
  sur le bouton d'effacement.
- CloseIcon.scss et HamburgerIcon.scss `&--navigation` lisent `--nav-hamburger-color`
  (header/_colors.scss, unité header-tokens). La prop `variant` de CloseIcon et de
  HamburgerIcon accepte 'navigation' (docstrings). Aucun appelant ne passe
  `variant="navigation"`. Le hamburger du header est coloré par nav-base.scss.
- C'est le défaut de A16 (SunMoonIcon), réglé au prompt 6 : l'icône peint en
  `currentColor`, le conteneur pose `color` (§1.3).

A29 — nav-base.scss rangé dans l'unité header-tokens.
- C'est une feuille de style de classes de rôle (.nav-link, .nav-toggle, .nav-rail…),
  importée seulement par Header.jsx (`import '../../nav-base.scss'`) ; son en-tête
  interdit de l'`@use` ailleurs. build-inventory.js la place pourtant dans les roots de
  header-tokens, et classifyFile la classe en 'tokens' par un cas particulier.
- Ses lectures `--nav-leaf-pad-*` / `--nav-parent-pad-*` sont posées par les composants
  du header (SidebarItem, SidebarGroup, TopbarItem, TopbarGroup). Le prompt 7 leur a donné
  un repli `0` pour que header-tokens passe check:registry. Seul header dépend de
  header-tokens.

À faire :
1. Icônes. Supprimer `&--search-bar` (SearchIcon, ClearIcon) et `&--navigation`
   (CloseIcon, HamburgerIcon), avec leurs replis. Retirer 'navigation' des valeurs
   documentées de `variant`. Vérifier que chaque SVG de ces quatre icônes peint en
   `currentColor` (fill et stroke) et que les variantes restantes (primary, secondary,
   tertiary, danger) ne lisent que des tokens globaux. Chercher dans tout l'item icons
   une autre lecture d'un token de feature : `grep -rn "var(--" src/components/icons`
   et comparer aux tokens de tokens-global.
2. Header. Si une couleur du header passait par ces variantes, le conteneur la pose en
   `color`. Aujourd'hui aucune ne passe par là : le rendu ne doit pas bouger.
3. nav-base.scss. Le retirer des roots de header-tokens et du cas particulier de
   classifyFile, pour qu'il rejoigne l'unité header. Mettre à jour le commentaire de
   l'unité header-tokens et, si elle cite nav-base, la description éditoriale de
   header-tokens dans registry/registry.json. Retirer ensuite les replis `0` de
   nav-base.scss : les variables sont déclarées dans la fermeture de header, et
   check:registry doit rester vert sans eux. `npm run build:inventory`,
   `npm run build:registry -- --sync`, puis `npm run build:registry`.
4. Docs. docs/content/fr/components/icons.mdx (variantes listées, playground) et
   docs/content/fr/features/header.mdx s'ils citent ces variantes ou nav-base.
   `npm run build:props` (docstring de `variant`).
5. Tests. Adapter un test qui couvrirait `variant="navigation"`. Ajouter un test
   Vitest : CloseIcon et HamburgerIcon rendus dans un conteneur coloré héritent de sa
   couleur (aucune classe de variante de feature).
6. CHANGELOG [Unreleased] : Breaking pour `icons` (`variant="navigation"` de CloseIcon
   et HamburgerIcon, classes `search-icon--search-bar` et `clear-icon--search-bar`
   retirées ; poser `color` sur le conteneur) ; Changed pour nav-base.scss, qui passe de
   l'item header-tokens à l'item header.

Vérifications : §3 de l'architecture, plus `npm run check:registry` (vert, sans repli
vers un token du header dans icons ni dans nav-base) et `npm run test:e2e`, dont les
captures du header du site (e2e/site/visual.spec.ts). Contrôle visuel du header sur
/fr/features/header et sur le site (`npm run dev`, puis arrêt du serveur), en clair et
en sombre : loupe, croix d'effacement au repos et au survol, hamburger, paddings des
liens de la barre et de la sidebar aux trois points de rupture.
```

---

## Prompt 11 — Items installables sans `src/i18n/` : vider `KNOWN_GAPS`, inventaire de `src/i18n/`

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | **oui** | `fix(registry): make chart, globe, header, table and pages installable without the app's i18n layer` |

Prérequis : prompt 7 commité (`scripts/check-registry-closure.js` et sa liste
`KNOWN_GAPS`), puis prompts 8 à 10 commités.

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md en entier (surtout §1.1, §1.3, §1.4 et
§3), puis CLAUDE.md (section src/i18n/ et règle « Formatage localisé »), puis
scripts/check-registry-closure.js (en-tête et KNOWN_GAPS), puis src/i18n/config.js,
src/i18n/formats.js et src/i18n/d3Locale.js. Ne commite pas. Termine par un résumé, le
résultat des vérifications et le message de commit proposé dans
CORRECTIONS_COMPOSANTS_PROMPTS.md.

Constat (vérifié, ne pas re-déduire ; relancer `npm run check:registry` pour la liste à
jour) : KNOWN_GAPS contient les imports `@/i18n/…` d'items distribués. src/i18n/ n'est
distribué par aucun item : installés seuls, ces items ont un import cassé.
- chart : SequentialLegend.jsx et utils/formatters.js importent `d3LocaleFor`
  (@/i18n/d3Locale) ; utils/fieldTypes.js importe `intlLocaleFor` (@/i18n/formats).
- globe : utils/zFormat.js importe `intlLocaleFor`.
- header : SearchBar.jsx importe `DEFAULT_LOCALE` (défaut de sa prop `locale`).
- table : Table.jsx et TableFooter.jsx importent `DEFAULT_LOCALE` (défaut de `locale`) et
  `intlLocaleFor`.
- pages : ContentPage.jsx et HomePage/homeConfig.js importent `DEFAULT_LOCALE` (repli de
  resolveLocalized) ; IndicatorExplorer.jsx importe `DEFAULT_LOCALE`, `intlLocaleFor` et
  `formatsFor`.
- Deux natures distinctes. FORMATS, formatsFor, intlLocaleFor et d3LocaleFor sont des
  conventions pures par langue ; seul leur repli lit DEFAULT_LOCALE. DEFAULT_LOCALE et
  LOCALES viennent de config/site.config.json, la configuration du site.
- Piège : rattacher src/i18n/config.js à une unité ferait entrer
  config/site.config.json dans les fichiers de l'item (mécanisme externalConfig de
  build-inventory). `npx shadcn add` écraserait alors la configuration du site
  consommateur. Ce fichier ne doit jamais être distribué.
- Même cause, autre symptôme : `npm run build:inventory` signale `d3-time-format` en
  « npm orphelin » (déclaré dans package.json, jamais importé). Seul
  src/i18n/d3Locale.js l'importe, et src/i18n/ n'est pas dans SCANNED_ROOTS de
  scripts/build-inventory.js : l'inventaire ne voit ni ses imports npm, ni les arêtes qui
  y mènent (c'est pour cela que build-registry laissait passer les imports `@/i18n/…`).

Le plan doit trancher :
- où vivent les conventions pures pour être distribuables (par exemple une unité
  src/utils/locale/ sans dépendance à la configuration, le repli étant passé en argument
  ou fixé dans l'unité), et comment src/i18n/ reste le point d'entrée unique de
  l'application : réexport lié à la configuration, sans seconde table FORMATS ;
- la valeur par défaut de la prop `locale` d'un composant distribué sans configuration
  du site (constante de l'unité, ou prop requise). Vérifier par grep que chaque
  appelant du site et des exemples passe `locale` : sinon le rendu du site changerait le
  jour où la langue par défaut du manifeste diffère de cette constante ;
- le cas de `pages` : ce sont des gabarits d'application. Ils reçoivent la langue par
  défaut de la route catch-all (props), ou bien ils sortent du registry. Justifier par
  rapport à l'usage des exemples `@of pages` dans la documentation ;
- la mise à jour de la règle « Formatage localisé » de CLAUDE.md, de la section
  src/i18n/, et de docs/content/fr/tutorials/internationalization.mdx si le chemin de
  `d3LocaleFor` ou de `intlLocaleFor` change. `npm run check:i18n` doit continuer à lire
  la même table FORMATS ;
- comment l'inventaire voit src/i18n/. Recommandation à confirmer : ajouter src/i18n à
  SCANNED_ROOTS et déclarer ce qui reste dans src/i18n/ (config, dictionnaires,
  getDictionary) comme une unité non distribuable (`distributable: false`, comme
  styles-app). Ses imports npm comptent alors, et un item distribué qui l'importerait
  recevrait une registryDependency non déclarée, que build-registry refuse : la règle
  devient une garde de l'inventaire, en plus de check:registry. Vérifier l'effet sur les
  fichiers aujourd'hui orphelins de src/features/i18n/ (LocaleSwitcher, LocaleRedirect,
  LocaleProvider), qui importent src/i18n/.

Ensuite :
1. Implémenter selon le plan. Aucune différence de rendu sur le site, en français comme en
   anglais.
2. Retirer de KNOWN_GAPS chaque entrée corrigée. Le script échoue sur une entrée
   périmée : c'est attendu. Si une entrée ne peut pas être corrigée, la garder avec une
   raison à jour et la lister dans le résumé. Ne pas retirer le mécanisme KNOWN_GAPS,
   c'est l'objet du prompt 12.
3. Si une nouvelle unité est créée : une ligne dans UNIT_DEFINITIONS, `npm run
   build:inventory`, `npm run build:registry -- --sync`, titre et description dans
   registry/registry.json, puis `npm run build:registry`.
4. Inventaire : `npm run build:inventory` ne signale plus `d3-time-format` en npm
   orphelin, et l'item qui porte `d3LocaleFor` déclare `d3-format` et `d3-time-format`
   dans ses `dependencies`. Les autres orphelins de la liste (polices, MDX, visx, graphql)
   ne relèvent pas de ce prompt : les lister dans le résumé avec leur cause probable,
   sans les traiter.
5. Tests : la nouvelle unité de conventions (repli d'une langue inconnue, séparateurs fr
   et en) ; Table, TableFooter et SearchBar rendus sans prop `locale`.
6. CHANGELOG [Unreleased] › Fixed (et Changed si un chemin d'import public change).
   `npm run build:props`.

Vérifications : §3 de l'architecture, plus `npm run check:registry` (vert, KNOWN_GAPS
vide ou réduit aux entrées justifiées), `npm run build:inventory` (plus de
`d3-time-format` orphelin), `node scripts/eject.js --dry-run` et
`npm run test:e2e`. Contrôle visuel du site (`npm run dev`, /fr et /en, puis arrêt du
serveur) : axes et légende d'un graphique, table et son pied, globe, recherche du header.
```

---

## Prompt 12 — Retirer la liste d'exceptions de `check:registry`

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | medium | non | `chore(registry): drop the known-gaps allowance from check:registry` |

À lancer seulement si le prompt 11 a vidé `KNOWN_GAPS`.

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md (§1.3, §1.4 et §3), puis CLAUDE.md,
puis scripts/check-registry-closure.js et scripts/check-registry-closure.test.js. Ne
commite pas. Termine par un résumé, le résultat des vérifications et le message de
commit proposé dans CORRECTIONS_COMPOSANTS_PROMPTS.md.

Précondition : KNOWN_GAPS est un tableau vide et `npm run check:registry` passe. Sinon,
s'arrêter sans rien modifier et lister les entrées restantes.

À faire :
1. Supprimer de scripts/check-registry-closure.js la constante KNOWN_GAPS, le paramètre
   `knownGaps` de checkRegistry, la détection des exceptions périmées, leur rendu dans
   formatReport et le décompte « known gaps » du message de succès. Garder HOST_PROVIDED,
   qui couvre un autre besoin (variables fournies par l'hôte).
2. Réécrire l'en-tête et les docstrings pour qu'ils décrivent l'état actuel seulement :
   tout défaut fait échouer le script, et un cas légitime se règle par un repli, une
   dépendance ou HOST_PROVIDED.
3. Tests : supprimer ceux des exceptions (masquage, exception périmée). Garder ceux de
   l'item valide, de l'item invalide et de HOST_PROVIDED.
4. Chercher les autres mentions des exceptions (CONTRIBUTING.md, CHANGELOG.md,
   CORRECTIONS_COMPOSANTS_*.md, commentaires) : `grep -rn "KNOWN_GAPS\|known gap" .
   --exclude-dir=node_modules`. L'entrée « check:registry » de CHANGELOG [Unreleased] est
   encore non publiée : la corriger en place si elle parle d'exceptions, sans ajouter
   d'entrée d'historique.

Vérifications : `npm run lint`, `npm run test`, `npm run check:registry`, puis
`npm run verify`.
```

---

## Prompt 13 — Messages d'erreur et d'avertissement en anglais

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | medium | non | `chore: write script and runtime error and warning messages in English` |

```text
Lis d'abord CORRECTIONS_COMPOSANTS_ARCHITECTURE.md (§1.4 et §3), puis CLAUDE.md
(section Language). Ne commite pas. Termine par un résumé, le résultat des vérifications
et le message de commit proposé dans CORRECTIONS_COMPOSANTS_PROMPTS.md.

Règle (§1.4) : commentaires en français ; docstrings, messages d'erreur et
d'avertissement en anglais. Les libellés d'interface, eux, restent dans les
dictionnaires et ne sont pas concernés.

Constat (vérifié, ne pas re-déduire) : check-fonts.js et check-registry-closure.js sont
déjà en anglais (prompt 7). Le reste écrit encore ses messages en français :
- scripts/ : eject.js, build-inventory.js, build-registry.js, validate-config.js,
  build-docs-index.js, check-i18n.js, build-props-doc.js, check-palette-sync.js,
  check-gql-documents.js, build-tokens-doc.js, sync-schema.js, mock-api-server.js,
  build-search-index.js, scripts/lib/*.js ;
- src/ (throw et console.warn/error) : Chart.jsx et MultiChart.jsx (« l'argument `y`
  est requis »), chart/utils/typeDetection.js, filter/utils/filterEngine.js,
  header (NavigationSideBar, NavigationProvider, useSearchIndex), i18n/LocaleProvider,
  theme (ThemeProvider, ThemeScope), lib/api (serverRequest, transports/mock),
  page-templates/utils/contentSource.js, docs/providers/DocsLocaleProvider.jsx.
  Compléter par `grep -rnE "console\.(warn|error|log)\(|throw new Error\(" src scripts`.

À faire :
1. Traduire chaque message : `console.*`, `throw new Error`, les tableaux d'erreurs
   et d'avertissements, les titres passés à `fail()`. Garder le préfixe de chaque
   script (`check-fonts:`, `[requestSafe]`…) et les noms de fichiers, de props et de
   commandes tels quels. Ne pas toucher aux commentaires.
2. Docstrings restées en français : les passer en anglais au passage, dans les fichiers
   touchés seulement.
3. eject.js : traduire ses messages de console et d'erreur. Ne pas traduire le contenu
   qu'il écrit dans le dépôt éjecté (README de départ, sections de .env.example) : c'est
   du contenu, pas un message.
4. Mettre à jour les tests qui vérifient un message (`toThrow(…)`, `toContain(…)`,
   attentes sur console.warn) et les pages docs/content/fr qui citent la sortie d'un
   script (`grep -rn "check-\|verify" docs/content/fr`).
5. CHANGELOG [Unreleased] › Changed : une entrée, car un message d'erreur peut être
   attendu par un outil tiers.

Vérifications : §3 de l'architecture (dont `npm run verify`), plus
`node scripts/eject.js --dry-run`. Lancer chaque script modifié au moins une fois et
relire sa sortie.
```

---

## Prompt 14 — Exemples et playgrounds dans la langue de la doc

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Opus 5.5 | high | **oui** | `feat(docs): render examples and playgrounds in the language of the documentation` |

Prérequis : prompt 12 commité. Indépendant du prompt 13.

```text
Lis d'abord CLAUDE.md (sections src/i18n/ et « Formatage localisé »),
DOCS_REFONTE_ARCHITECTURE.md (décision D7), puis
src/features/docs/providers/DocsLocaleProvider.jsx,
src/app/(docs)/[locale]/layout.docs.jsx,
src/features/docs/components/ComponentPreview/ComponentPreview.jsx,
src/features/docs/components/PagePreview/PagePreview.jsx,
src/features/docs/components/ComponentPlayground/ComponentPlayground.jsx, deux
playgrounds (docs/playgrounds/select-menu.jsx, docs/playgrounds/header.jsx) et trois
exemples (registry/examples/table-empty.jsx, criterion-menu-basic.jsx,
page-summary.jsx). Ne commite pas. Termine par un résumé, le résultat des vérifications
et le message de commit proposé dans CORRECTIONS_COMPOSANTS_PROMPTS.md.

Constat (vérifié, ne pas re-déduire) :
- Sans `labels` ni `locale`, un composant parle anglais et suit les conventions
  anglaises : DEFAULT_LABELS, FALLBACK_LOCALE = 'en' (src/utils/locale/formats.js),
  DEFAULT_DATE_ORDER = 'MDY', dateMask MM/DD/YYYY, firstDayOfWeek 0,
  search-index.en.json pour SearchBar. Le site passe partout libellés et langue.
- La doc, elle, ne passe rien. ComponentPreview et PagePreview rendent `<Example />`
  sans props ; ComponentPlayground rend `<Render {...unwrapExpr(props)} />` avec les
  seules props dérivées des contrôles (`toProps`). Sur /fr, les aperçus affichent donc
  des boutons, messages et dates à l'anglaise autour d'un contenu français.
- Le layout de la doc charge le dictionnaire complet (`getDictionary(locale)`) mais ne
  transmet au DocsLocaleProvider que `dictionary.docs` : les espaces de noms des
  composants (table, selectMenu, filter, chart…) n'atteignent pas les clients.
- 107 exemples dans registry/examples, 22 playgrounds dans docs/playgrounds. Les
  exemples sont des items `registry:block` : leur source est installée par la CLI et
  affichée dans l'onglet Code. Ils ne peuvent importer ni src/i18n/ (unité
  non distribuable `i18n-app`) ni src/features/docs/ (`check:registry` les vérifie).
- D7 : la source d'un exemple n'est pas traduite. Son contenu (titres, données, noms
  de pays, arbre de navigation inline) reste tel quel ; seul l'habillage des composants
  (libellés, formats) doit suivre la langue de la doc.
- Deux attentes e2e de la doc ont été passées en anglais pour accepter cet état :
  e2e/docs/edge-cases.spec.ts ('No row matches the filters.') et e2e/docs/pages.spec.ts
  (combobox 'Value'). Les dates de registry/examples/constraint-field-date-range.jsx et
  docs/playgrounds/constraint-field.jsx sont écrites MM/DD/YYYY.
- registry/examples/page-summary.jsx fige `intlLocaleFor('fr')` ;
  registry/examples/type-aware-input-locale.jsx passe volontairement des conventions
  en-US (c'est sa démonstration : le garder tel quel).
- docs/playgrounds/header.jsx importe encore `@/i18n/config` alors qu'il lit déjà
  `defaultLocale` dans useDocsLocale().

Le plan doit trancher :
- comment un exemple reçoit la langue. Recommandation à confirmer : ComponentPreview et
  PagePreview rendent `<Example locale={locale} dictionary={dictionary} />`, et un
  exemple concerné devient `const Example = ({ locale, dictionary } = {}) => …`, qui
  passe `locale` et `labels={dictionary?.table}` (même forme que le site, donc un
  onglet Code qui montre l'usage canonique). Installé seul et rendu sans props, il garde
  les défauts anglais. Écarter tout contexte lu par les composants : un composant ne lit
  jamais le dictionnaire (CLAUDE.md) ;
- la liste exacte des exemples concernés : ceux qui rendent un composant à
  DEFAULT_LABELS ou à `locale`/`intlLocale`/`dateMask`/`dateOrder`/`firstDayOfWeek`.
  Les autres ne changent pas. Pour les conventions de date et de nombre, passer
  `formatsFor(locale)` de `@/utils/locale/formats` (l'exemple déclare alors
  `@item utils-locale`) ;
- comment la doc transmet le dictionnaire aux clients : prop `dictionary` (complète ou
  limitée aux espaces de noms des composants) du DocsLocaleProvider, en plus de
  `labels` ;
- les playgrounds : comment chacun déclare l'espace de noms de son composant et ses
  props de langue (par exemple `scaffold.labelsKey` et `scaffold.locale`), et si ces
  props apparaissent dans le code généré. Recommandation : injectées au rendu, absentes
  du code généré, qui montre les props explorées ;
- les bornes de date des démos : écrites dans l'ordre de la langue de la doc, ou en
  `Date` / ISO converties par l'exemple. Une borne écrite JJ/MM lue MDY est invalide.

Ensuite :
1. Implémenter selon le plan. Sur /fr, les aperçus et playgrounds sont en français
   (libellés, séparateurs, dates JJ/MM/AAAA, semaine du lundi) ; sur /en, en anglais.
2. Remettre en français les deux attentes e2e citées. Ajouter un test e2e : un même
   aperçu (par exemple table-empty) affiche son message vide en français sur /fr et en
   anglais sur /en. Ajouter un test unitaire : un exemple modifié, rendu sans props,
   affiche les défauts anglais (c'est ce que reçoit celui qui l'installe).
3. `npm run build:registry -- --sync` puis `npm run build:registry` si des `@item`
   changent ; `npm run check:registry` vert.
4. docs/playgrounds/header.jsx : retirer l'import de `@/i18n/config`.
5. CONTRIBUTING.md (rédaction d'un exemple) et
   docs/content/fr/tutorials/internationalization.mdx : décrire la convention
   `({ locale, dictionary })` des exemples, en décrivant l'état actuel seulement.
6. CHANGELOG [Unreleased] › Changed (documentation) ; `npm run build:props`.

Vérifications : `npm run lint`, `npm run verify`, `npm run check:registry`,
`node scripts/eject.js --dry-run`, `npm run test:e2e`. Contrôle visuel de la doc
(localhost:3001, lancée par l'utilisateur), /fr et /en, clair et sombre : une page
Table, CriterionMenu, MultiCriterionMenu, TypeAwareInput (calendrier), Chart, Header
(recherche), la section Pages et un playground de chacun.
```

---

## Prompt 15 — Devise : une donnée, pas une convention de langue

| Modèle | Effort | Plan mode | Commit suggéré |
|---|---|---|---|
| Sonnet 5.5 | high | non | `fix(format): stop deriving the currency from the locale` |

Indépendant des prompts 12 à 14.

```text
Lis d'abord CLAUDE.md (règle « Formatage localisé »), puis src/utils/locale/formats.js,
src/utils/locale/d3Locale.js, src/utils/format/formatNumber.js,
src/features/chart/utils/formatters.js et
docs/content/fr/tutorials/internationalization.mdx (étape « Déclarer les formats »).
Ne commite pas. Termine par un résumé, le résultat des vérifications et le message de
commit proposé dans CORRECTIONS_COMPOSANTS_PROMPTS.md.

Constat (vérifié, ne pas re-déduire) :
- `FORMATS[l].currency` ('EUR' pour fr, 'USD' pour en) n'est lu par aucun code. Le
  tutoriel d'internationalisation l'affiche dans l'exemple d'ajout d'une langue.
- formatNumber utilise `f.currency || 'EUR'` pour `style: 'currency'`. Tous les exemples
  et le site passent `currency` explicitement.
- Les définitions d3 viennent de `d3-format/locale/fr-FR` et `en-US` : un spécificateur
  avec `$` (par exemple un `displayFormat` d'API `$,.0f`) affiche « € » après le nombre
  en français et « $ » devant en anglais.

Décision (prise, ne pas rediscuter) : la devise appartient à la donnée, pas à la langue.
Changer de langue ne doit jamais changer la valeur affichée : 1 000 € reste 1 000 € (ou
€1,000) sur /en, jamais $1,000. Seuls la position du symbole et les séparateurs suivent
la langue, et Intl s'en charge.

À faire :
1. Retirer `currency` de FORMATS, de son typedef et du tutoriel.
2. formatNumber : plus de devise implicite. `style: 'currency'` sans `currency` formate
   un nombre décimal et émet une fois, hors production, un `console.warn` en anglais
   qui nomme l'option manquante. Docstring à jour.
3. d3 : construire les locales de d3LocaleFor avec une devise neutre (`['', '']`), pour
   que `$` n'invente aucun symbole ; le symbole d'une mesure vient de son `unit`
   (suffixe déjà géré par les formateurs). Le commenter dans d3Locale.js et le dire
   dans la doc du Chart (section format) en une phrase.
4. Tests : formatNumber (devise explicite en fr et en ; devise absente → nombre et
   avertissement unique) ; d3LocaleFor (`$,.0f` ne produit ni « € » ni « $ »).
5. CHANGELOG [Unreleased] › Breaking (devise implicite retirée) ; `npm run build:props`.

Hors périmètre, à citer dans le résumé : une devise portée par les métadonnées de champ
de l'API (code ISO), que les formateurs du graphique et du tableau liraient. Cela
demande une évolution de dashboard-template-api.

Vérifications : `npm run lint`, `npm run verify`, `npm run check:registry`,
`npm run test:e2e`.
```
