# Corrections des composants avant la traduction — architecture

Prompts d'exécution : [CORRECTIONS_COMPOSANTS_PROMPTS.md](./CORRECTIONS_COMPOSANTS_PROMPTS.md).

Ces corrections passent **avant le prompt 16** de
[DOCS_REFONTE_PROMPTS.md](./DOCS_REFONTE_PROMPTS.md). Plusieurs d'entre elles modifient
des pages françaises de la documentation et ajoutent des libellés aux dictionnaires. La
traduction anglaise partira ainsi de pages et de dictionnaires à jour.

Tout se passe dans un seul dépôt : `dashboard-template-frontend`. Aucune anomalie ne
touche l'API (`dashboard-template-api`) ni la base (`dashboard-template-database`).

---

## 0. Tri des anomalies

Chaque anomalie a été vérifiée dans le code le 9 décembre 2026, sur la branche
`qb-templatization` (commit `c1edaa7`).

| # | Anomalie | Constat | Verdict | Prompt |
|---|---|---|---|---|
| A1 | Test de la heatmap photographié trop tôt | Dans le navigateur, la heatmap dessine bien ses 120 cellules. Les deux références (`etroit`, `large`) montrent une grille vide : le test capture avant le rendu des cellules, et `maxDiffPixelRatio: 0.2` le masque. | Corriger | 1 |
| A2 | Accents graves dans le sommaire | `extractHeadings` (`scripts/lib/docsIndex.js`) garde le texte brut du titre. Aucun titre actuel ne contient de code, mais plusieurs en contenaient avant la réécriture, et la traduction peut en réintroduire. | Corriger (latent, coût minime) | 1 |
| A3 | PropsTable : « Toute autre prop est transmise… » en dur | **Déjà corrigé** : `PropsTable.jsx:122` lit `labels.propsTable.restProps`, présent en `fr` et en `en`. | Rien à faire | — |
| A4 | ConstraintField : premier mouvement sur une plage vide | `applyThumb` (`ConstraintField.jsx:323-330`) recopie la valeur déplacée sur l'autre borne quand celle-ci est vide. Idem en plage de dates. | Corriger, priorité haute | 2 |
| A5 | ConstraintField : « Hors de … » non traduisible | Chaîne en dur aux lignes 436, 441 et 453. Les bornes numériques ne sont pas non plus formatées selon `intlLocale`. | Corriger | 2 |
| A6 | CalendarMonth : Début/Fin ignorent le premier jour de la semaine | `handleGridKeyDown` calcule la colonne avec `getDay()` sans retrancher `firstDayOfWeek`. | Corriger | 3 |
| A7 | CalendarMonth : focus perdu au-delà de `maxDate` | Un jour hors bornes est rendu en `<span>`. Si le jour focusable tombe dessus, aucun bouton ne porte `tabIndex=0`. La navigation (boutons, Page suivante, flèches, sélecteur de mois) mène aussi à des mois entièrement hors bornes. | Corriger | 3 |
| A8 | SelectMenu : liste ouverte après Tab | Fermeture seulement au clic extérieur, à Échap et à la sélection. | Corriger | 4 |
| A9 | SelectMenu : ni chargement ni erreur | `useSelectOptions` renvoie `loading` et `error`, que `SelectMenu` ignore. La liste affiche « Aucun résultat » pendant le chargement. | Corriger | 4 |
| A10 | SelectMenu : `aria-label` écrase un `<label>` externe | `aria-label` est toujours posé (ligne 502). Il prime sur `<label htmlFor={id}>`. | Corriger | 4 |
| A11 | Tooltip écrase un `aria-describedby` existant | `cloneElement(children, { 'aria-describedby': tooltipId })`. | Corriger | 5 |
| A12 | ChannelLegend et ToolbarButton ignorent le focus clavier | ChannelLegend : `onMouseEnter`/`onMouseLeave` seulement. ToolbarButton : l'infobulle ne s'affiche qu'à `:hover`. | Corriger | 5 |
| A13 | LinkCard lit le titre deux fois | `alt={title}` sur l'image, puis le titre en `<h3>` dans le même lien. | Corriger | 5 |
| A14 | VisuallyHidden et SkipLink cassés par une prop | `{...props}` est étalé après `className` (VisuallyHidden) et après `onClick` (SkipLink). | Corriger | 5 |
| A15 | SizeLegend dépend de `.sr-only` | Classe définie dans `styles/globals/accessibility.scss`, non distribuée. ThemeToggleButton et TopbarToggleButton redéfinissent `.sr-only` globalement. | Corriger | 6 |
| A16 | SunMoonIcon dépend des tokens de `theme` | `--theme-toggle-icon(-hover)` et le sélecteur `.theme-toggle` viennent de la feature `theme`. L'item `icons` n'en dépend pas. | Corriger | 6 |
| A17 | L'item `theme` annonce un script qu'il n'installe pas | Le script vit en dur dans `src/app/layout.tsx`. La page `theme-toggle.mdx` le fait copier. | Corriger : livrer le script dans l'item | 6 |
| A18 | `theme` seul ne définit pas `--header-control-size` | `--theme-toggle-size` en dérive (`ThemeToggleButton/_tokens.scss:11`). | Corriger | 6 |
| A19 | Description de `footer` : « colonnes de liens » | Le Footer n'a ni colonnes ni liens configurables. | Corriger | 6 |
| A20 | Logo du header à largeur nulle | `.logo` a `width: auto` dans un conteneur flex qui rétrécit. | Corriger | 6 |
| A21 | Compteur de Table en dur | `Table.jsx:338-340` écrit « n lignes » alors que `labels.rowCount` existe. | Corriger | 8 |
| A22 | Trois textes des filtres en français | `CriterionCard.jsx:70`, `ValueField.jsx:77`, `MultiCriterionMenu.jsx:481`. | Corriger | 8 |
| A23 | `lockedVariables` exige un montage tardif | `buildCards` lit `variables` au montage. `lockSig` ne change pas quand les métadonnées arrivent. L'exemple et la page contournent avec un `return null`. | Corriger dans le composant | 9 |
| A24 | Libellés de ConstraintField absents du site | `IndicatorExplorer` passe `dictionary.filter` seul au menu : le namespace `constraintField` (« Hors de … », « Doit être ≤ max »…) n'atteint pas ConstraintField. Relevé pendant le prompt 2. | Corriger | 8 |
| A25 | Libellés de SelectMenu absents des menus de filtre | Aucun des quatre SelectMenu des filtres ne reçoit le namespace `selectMenu` : variable, opération (CriterionMenu) et connecteur (Connector) n'ont pas de `labels`, le menu de valeurs (ValueField) reçoit ceux de `filter`. Le site anglais affiche « Chargement… », « Aucun résultat », « Ouvrir la liste », « Retirer France ». Relevé pendant le prompt 4. | Corriger | 8 |
| A26 | Items qui importent `src/i18n/` | chart, globe, header, table et pages importent `@/i18n/config`, `formats` ou `d3Locale`. Aucun item ne distribue src/i18n/ : installés seuls, ils ont un import cassé. src/i18n/ est hors des racines de l'inventaire, qui ne voit donc ni ces arêtes ni ses imports npm (`d3-time-format` y passe pour orphelin). Relevé par le prompt 7, mis en exceptions connues (`KNOWN_GAPS`). | Corriger, puis retirer les exceptions | 11, 12 |
| A27 | Messages d'erreur en français | Scripts (`scripts/`) et erreurs d'exécution (`throw`, `console.warn`) écrits en français, alors que les docstrings sont en anglais. | Passer en anglais | 7 (check-fonts), 13 |
| A28 | Variantes de couleur des icônes nommées d'après le header | `&--search-bar` (SearchIcon, ClearIcon) et `&--navigation` (CloseIcon, HamburgerIcon) lisent des tokens du header. Aucun appelant ne s'en sert. Le prompt 7 leur a donné un repli. | Corriger comme A16 : `currentColor`, couleur posée par le conteneur | 10 |
| A29 | `nav-base.scss` rangé dans `header-tokens` | Feuille de style de classes de rôle importée seulement par Header.jsx, classée en tokens par build-inventory. Ses variables de padding sont posées par les composants du header ; le prompt 7 leur a donné un repli `0`. | La rattacher à l'item header, retirer les replis | 10 |

Le prompt 7 ajoute un garde-fou. Il détecte la famille de défauts A15, A16 et A18 : un
item du registry qui lit une variable CSS, une classe ou un module qu'il n'installe pas.
Les défauts qu'il trouve sans pouvoir les corriger en une ligne entrent dans une liste
d'exceptions ; les prompts 11 et 12 la vident puis la retirent. Les défauts qu'il a
contournés par un repli (A28, A29) sont corrigés au prompt 10.

---

## 1. Règles communes

### 1.1 Libellés

- Un composant déclare ses textes dans `DEFAULT_LABELS` (français) et les fusionne avec
  `mergeLabels(DEFAULT_LABELS, labels)`. Il n'importe jamais `src/i18n/`.
- Une phrase avec une valeur passe par `interpolate` ; une quantité, par `pluralize`
  (`src/utils/i18n/`). Pas de concaténation.
- Chaque nouvelle clé est ajoutée aux dictionnaires `fr` **et** `en`, dans le namespace
  existant de l'unité (`constraintField`, `selectMenu`, `filter`, `table`…).
  `npm run check:i18n -- --strict` doit passer.
- Nombres et dates : formatés avec `intlLocale` (prop existante) ou `d3LocaleFor`.
  Jamais de `'fr-FR'` en dur.

### 1.2 Composition des props

Une prop transmise par l'appelant **compose** avec le comportement du composant. Elle ne
le remplace jamais.

- `className` : concaténée à la classe du composant.
- Gestionnaires (`onClick`, `onFocus`…) : celui de l'appelant est appelé, puis celui du
  composant, sauf si l'appelant a appelé `event.preventDefault()`.
- `aria-describedby` : les identifiants sont concaténés, séparés par une espace.
- `{...props}` est étalé **avant** les props calculées, puis les props calculées
  intègrent les valeurs de l'appelant.

### 1.3 Autonomie des items du registry

Un item installé seul, avec ses `registryDependencies`, doit fonctionner. Concrètement :

- Toute `var(--x)` lue sans repli est définie dans l'item ou dans une de ses
  dépendances (transitives).
- Aucune classe globale de l'unité `styles-app` (non distribuée) n'est utilisée. Pour
  masquer visuellement : le mixin `visually-hidden` de `styles/utils/visually-hidden.scss`
  (dans `tokens-global`), appliqué à une classe du composant, ou le composant
  `VisuallyHidden`.
- Une icône prend sa couleur de `currentColor`. C'est le conteneur qui la colore.
- Quand une feature A dépend d'une feature B, A peut surcharger un token de B. B ne lit
  jamais un token de A.
- Après toute modification d'un fichier distribué : `npm run build:registry`. Le titre et
  la description d'un item sont des champs éditoriaux : on les modifie dans
  `registry/registry.json`, que `build:registry` préserve.

### 1.4 Documentation et historique

- Si un comportement visible change, la page française concernée
  (`docs/content/fr/…`) est mise à jour dans la même session. Les pages anglaises
  n'existent pas encore pour ces sections : ne pas les créer.
- Commentaires et pages décrivent l'état actuel seulement. Pas de « désormais »,
  « avant », « corrigé ». L'historique va dans `CHANGELOG.md`, section `[Unreleased]`,
  sous `Fixed` (ou `Added` pour une prop nouvelle).
- Docstrings en anglais (Google), commentaires en français, composants en
  `const Name = (…) => {…}` + `export default` (CLAUDE.md).
- Messages d'erreur et d'avertissement en anglais : sorties des scripts, `throw`,
  `console.warn` / `console.error`. Les libellés d'interface restent dans les
  dictionnaires.

### 1.5 Tests

Chaque correction de comportement reçoit un test Vitest qui échoue avant la correction
et passe après. Les fichiers de test existent déjà à côté de la plupart des composants
(`*.test.jsx`). Pour l'accessibilité au clavier, tester avec `@testing-library/user-event`
(Tab, flèches, Échap).

---

## 2. Décisions de conception

### 2.1 Heatmap (A1)

Le test attend un état observable : les cellules `.chart-marks-heatmap-cell` sont
présentes, au nombre attendu (10 pays × 12 mois = 120), et ce nombre est stable sur deux
frames. Ensuite seulement, la capture. La tolérance redescend au plus bas qui passe de
façon fiable sous charge (objectif : la valeur par défaut du projet, 0,02). Les deux
références sont régénérées et contrôlées à l'œil : elles doivent montrer les cellules.

### 2.2 Sommaire (A2)

`extractHeadings` produit deux valeurs à partir d'un titre : l'`id`, inchangé
(`slugify` ignore déjà la ponctuation), et un `text` débarrassé de la syntaxe Markdown en
ligne (code, emphase, liens). Le sommaire reste du texte brut.

### 2.3 ConstraintField (A4, A5)

- Sur une plage dont une borne est vide, la borne vide prend l'extrémité de la piste de
  son côté : `trackMinN` pour la borne basse, `trackMaxN` pour la borne haute. C'est la
  position où la poignée est déjà dessinée. Le premier mouvement émet donc une plage
  complète et valide `[v, max]` ou `[min, v]`.
- Même règle au clic sur le rail : le choix de la poignée la plus proche utilise ces
  positions dessinées. Même règle en plage de dates (`"A → B"`).
- Nouveau libellé `outOfBounds: 'Hors de {range}'`. `{range}` est formaté selon
  `intlLocale` pour les nombres et selon `dateOrder` pour les dates.

### 2.4 CalendarMonth (A6, A7)

- Début/Fin : colonne = `(getDay() - firstDayOfWeek + 7) % 7`.
- Le jour focusable est toujours un jour sélectionnable du mois affiché. S'il tombe hors
  bornes, il est ramené au premier ou au dernier jour sélectionnable.
- On n'atteint jamais un mois entièrement hors de `[minDate, maxDate]` : bouton
  précédent/suivant désactivé (`disabled`, pas masqué), Page précédente/suivante et
  flèches sans effet à la limite (le focus reste en place), options du sélecteur de mois
  désactivées.

### 2.5 SelectMenu (A8, A9, A10)

- La liste se ferme quand le focus quitte le composant (Tab, Maj+Tab, clic ailleurs).
  Les options ne prennent jamais le focus (`aria-activedescendant`) : le focus reste
  dans l'input.
- Chargement : une ligne « Chargement… » et `aria-busy="true"` sur la liste. Erreur : une
  ligne d'erreur. « Aucun résultat » n'apparaît que hors chargement et hors erreur. Le
  mode `options` statique reçoit deux props nouvelles, `loading` et `error`, pour que
  l'appelant qui charge lui-même ses options (CriterionMenu) affiche les mêmes états.
- Nom accessible, par priorité : `aria-labelledby` de l'appelant, puis `aria-label` de
  l'appelant, puis aucun quand `id` est fourni (l'appelant pose un `<label htmlFor>`),
  puis le libellé par défaut. Chaque appelant qui passe un `id` sans `<label>` passe un
  `aria-label`.

### 2.6 Script d'initialisation du thème (A17)

Le script quitte `layout.tsx` pour la feature `theme`, construit à partir de
`THEME_STORAGE_KEY` (une seule source pour la clé). La feature exporte un composant
serveur `ThemeInitScript` qui rend la balise `<script>`. `layout.tsx` l'importe.
L'item `theme` le distribue, et la page `theme-toggle.mdx` montre l'import au lieu du
copier-coller.

### 2.7 Taille du bouton de thème (A18)

L'item `theme` définit lui-même `--theme-toggle-size` à partir d'un token de
`typography.scss`. La feature `header`, qui dépend de `theme`, le surcharge à partir de
`--header-control-size`. La dépendance va dans le bon sens.

### 2.8 `lockedVariables` (A23)

Le menu se monte avant ou après les métadonnées. Une carte figée dont la variable n'a
pas encore de métadonnées est complétée dès qu'elles arrivent : type, opération (figée ou
première permise), valeur par défaut. Mécanisme : ajustement pendant le rendu, sur une
signature des métadonnées des variables figées, comme `lockSig`. L'exemple perd son
`return null` et la page perd sa mise en garde.

---

## 3. Vérifications

Celles du §12 de [DOCS_REFONTE_ARCHITECTURE.md](./DOCS_REFONTE_ARCHITECTURE.md),
dans cet ordre : `npm run lint`, `npm run test`, `npm run build:docs-index`,
`build:registry` / `build:props` si concernés, puis `npm run verify`. L'utilisateur fait
tourner la doc sur `http://localhost:3001`. Contrôle visuel avec le MCP Playwright, en
clair et en sombre. `npm run test:e2e` quand un composant visuel change.

Aucune session ne commite. Chacune termine par un résumé, le résultat des vérifications
et le message de commit proposé dans le fichier de prompts.
