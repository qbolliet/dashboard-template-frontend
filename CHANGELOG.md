# Changelog

All notable changes to this template are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/) as
scoped for a distribute-by-copy template — see [CONTRIBUTING.md](./CONTRIBUTING.md#versioning)
for what counts as a breaking change here. Because most users install by
copying a snapshot (*Use this template*) or pulling individual pieces from
the [registry](./CONTRIBUTING.md#adding-a-component-to-the-registry) rather
than tracking git history, this file is the only record of what changed
since the copy they took.

## [Unreleased]

### Breaking

- **Components fall back on English.** A component rendered without `labels` or
  `locale` now speaks English and follows English conventions, like most component
  libraries: every `DEFAULT_LABELS` (and `DEFAULT_OPERATION_LABELS`, the shared toolbar
  tools, the chart toolbar features), `FALLBACK_LOCALE = 'en'` in `utils-locale`
  (`1,234.5`, `en-US` d3 formatters), `DEFAULT_INTL_LOCALE = 'en-US'` in `utils-format`,
  `DEFAULT_DATE_ORDER = 'MDY'` with `dateMask = 'MM/DD/YYYY'` and `firstDayOfWeek = 0`
  for the date inputs and filter engines, and the `search-index.en.json` index of
  `<SearchBar>`. To keep the French behaviour, pass `labels` from a dictionary and
  `locale` (or `intlLocale`, `dateMask`, `dateOrder`, `firstDayOfWeek`), as the site
  does: its rendering is unchanged. Dates written `DD/MM/YYYY` without a `dateOrder`
  are now read month first.
- **The currency is no longer derived from the language.** A currency belongs to the
  data, so changing the language never changes the value shown: 1,000 € stays 1,000 € (or
  €1,000) on `/en`, never $1,000. `FORMATS[locale].currency` is removed from
  `utils-locale`. `formatNumber` (`utils-format`) no longer falls back on `'EUR'`:
  `style: 'currency'` without a `currency` code formats a plain number and logs one
  warning outside production — pass `currency: 'EUR'` explicitly. `d3LocaleFor` builds its
  locales with an empty currency, so the `$` of a d3 specifier (`$,.0f`) prints no symbol
  instead of « € » in French and « $ » in English; a measure's symbol comes from its `unit`.
- **`chart.resetZoom` replaces `toolbar.resetZoom`** in the dictionaries, and
  `globe.resetZoom` is added: `<Chart>` and `<Globe>` pass the label of their reset
  button through `uiLabels`. `<Chart>` forwards `uiLabels` to `<MultiChart>`.

- **`icons` — the color variants named after the header are removed.**
  `variant="navigation"` of `<CloseIcon>` and `<HamburgerIcon>`, and the
  `search-icon--search-bar` and `clear-icon--search-bar` classes, no longer exist. These
  icons are painted with `currentColor`: set `color` on the container, at rest and on
  hover. The hover background of `.clear-icon--hoverable` is `--color-surface-muted`.
- **`utils-i18n` — `localePath` loses its `prefix` option.** The locale is always the
  first path segment now: `readLocaleFromPath(pathname, { locales })`,
  `swapLocaleInPath(pathname, next, { locales })` and `localeHomePath(locale)` (which
  returns `/<locale>`). A `prefix` passed by an existing caller is ignored; a site that
  mounts its locales under a prefix must strip it before calling these helpers.
- **`utils-navigation` — `basePaths.js` is removed**, with `DEMO_BASE_PATH`. Nothing
  mounts the site under a prefix anymore (see *Changed* below); a consumer that imported
  the constant replaces `${DEMO_BASE_PATH}/${locale}` with `/${locale}`.
- **Manifest — the `about` page type is replaced by `content`.** `AboutPage` rendered a
  fixed text from the dictionaries (`pages.aboutSources`, `pages.aboutProse`, both
  removed); a `content` page renders the Markdown or MDX file named by its `source` (see
  *Added*). Migrate a node by changing its `type` and adding a `source`; the former text
  of the demo's About page lives on in `config/content/pages/about.{fr,en}.md`.

- **`<Globe>` — layer API aligned on `<Chart>`.** `points` and `arcs` now each take a
  layer spec, a "mini-Chart": `{ data, mark, hue, z, labels, format }` (plus `fill`,
  `pulse` and `icon` for points). An array alone is still accepted as a shorthand for
  `{ data }`, so `<Globe points={rows} arcs={flows} />` keeps working. The flat props of
  the earlier entries below (`arcHue`, `arcVariant`, `pointVariant`, `pointSize`,
  `pointPulse`, `labels`) are gone, with no alias:

  | Before | After |
  |---|---|
  | `pointVariant="badge" \| "dot"` | `points.mark = 'badge' \| 'bubble'` (the sober dot is a bubble without `hue` or `z`) |
  | `pointSize="key"` | `points.z = 'key'` |
  | `pointSize={12}` (px) | removed: `--globe-marker-size` / `--globe-marker-dot-size` tokens |
  | `pointPulse` | `points.pulse` (default: on for a badge, off for a bubble) |
  | `iconFor` | `points.icon` (badge only) |
  | `colorFor` | removed: `points.hue[0]` — precompute a categorical column to color by thresholds |
  | `tooltipFor` | removed: structured tooltip of `<Chart>`, toggled by the `tooltips` tool |
  | `arcVariant` | `arcs.mark` |
  | `arcHue` | `arcs.hue` |
  | `arc.value` ∈ [0, 1] | `arcs.z = 'key'`, any scale (divided by the largest value) |
  | `labels.color` / `labels.style` (flows) | `arcs.labels.color` / `arcs.labels.style` |
  | `labels.size` | `points.labels.z` |

  New in the same move: `points.hue` on bubbles encodes color, style (hatch when filled,
  dashed outline with `fill: 'line'`) and marker shape with the grammar of
  `<BubbleMarks>` — badges take `hue[0]` as color; both layers share `GLOBE_PALETTE`
  (PALETTE minus its blue hues) without collision: the flow colors continue after the
  point categories, and a category found in both layers keeps one color. One `ChannelLegend` per layer; hovering an item
  emphasizes the matching points (new engine method `setPointHighlight`) or flows.
  `title` (figure caption and accessible name, as on `<Chart>`), `fields` and
  `format.z` (formatting of `z` in the tooltip and the size legend, same precedence as
  `<Chart>`). The tooltip is now the chart's, rendered by React: the engine only reports
  the hovered target (`onHover`, on change) and moves the host element, so no data is
  injected as HTML any more — the badge icon is the only trusted HTML left. The
  `globe.flowIntensity` UI label is gone. New registry examples `globe-bubble-hue` and
  `globe-hero`; the others are migrated. Engine options renamed accordingly
  (`arcMark`, `pointMark`, `pointRatioFor`, `arcRatioFor`, `point*For` accessors).
- **`ChartTooltip` promoted to `src/components/tooltip/DataTooltip/`** (second consumer:
  the globe), with an optional `subtitle` and an optional `position` (without it the
  host positions the bubble). Classes `.chart-tooltip*` → `.data-tooltip*`, tokens
  `--chart-tooltip-*` → `--data-tooltip-*`. `GlobeTooltip` (HTML templates and their
  styles) is removed.
- **Shared encoding and toolbar primitives.** `hatchScale`, `markerScale`, `HATCH_TYPES`
  and `MARKER_TYPES` moved from `src/features/chart/utils/encoding.js` to
  `src/utils/encoding/scales.js` (still re-exported by `@/features/chart`); `fieldOf`
  and `typeFromField` to `src/utils/format/fields.js` (still re-exported by
  `fieldTypes.js`). New `tooltipTool()` factory in `src/components/toolbar/tools.js` and
  `TooltipIcon`, shared by the chart and globe toolbars; `ToolIcon.Tooltip` and
  `GlobeToolIcon.tip` are removed. `ChannelLegend` accepts a `className`.

### Added

- **New guard `npm run check:registry`** (part of `npm run verify` and of CI): every
  registry item, installed with its `registryDependencies`, must install what it reads.
  Examples are checked too, against the items their `@item` lines declare.
  It fails when a stylesheet reads a `var(--x)` without a fallback that nothing in the
  item's closure declares, when a `className` names a class defined only in a stylesheet
  no item distributes (such as `.sr-only`), or when an import resolves to a file outside
  the closure or to no file at all.
- **Registry item `utils-locale`** (`src/utils/locale/`): the per-locale formatting
  conventions (`FORMATS`, `formatsFor`, `intlLocaleFor`) and the d3 formatters bound to a
  locale (`d3LocaleFor`). It reads no site configuration: an unknown locale falls back on
  English (`FALLBACK_LOCALE`), or on the fallback locale passed as second argument. It declares `d3-format`
  and `d3-time-format`; `chart`, `globe`, `table` and `pages` depend on it.
- **`npm run check:i18n` checks the formatting conventions**: every locale of
  `site.locales` needs an entry in `FORMATS` (`src/utils/locale/formats.js`).
- **`npm run build:registry` rejects an item that ships a file of `config/`.** Installed,
  it would overwrite the site's own file at the same path. The app reads its
  configuration and passes the data to components as props.
- **`filter` — default operation labels** (`DEFAULT_OPERATION_LABELS`, in
  `filterTypes.js`). An operation that `operationLabels` does not label shows its default
  label rather than its enum value: `<CriterionMenu>` and `<MultiCriterionMenu>` installed
  without `config/filter/operations.json` show words. The site's labels still come from
  that file.
- **Registry items `hooks-field-metadata`, `hooks-field-stats`, `utils-clipboard` and
  `utils-highlight`.** They ship modules that `select-menu`, `constraint-field`, `filter`
  and `table` import (see *Fixed*).
- **`<LinkCard>` — `imageAlt` prop.** Alternative text of the image, for an image that
  carries information. Empty by default (see *Fixed*).
- **Whole-page registry examples — `page-home`, `page-summary`, `page-section`,
  `page-detail`.** Four installable examples that assemble a complete page on the mock
  transport, with no configuration: a hero and link cards; a row of `StatCard` fed by one
  `getAggregates` request, then a `Table`; a `Globe` and link cards to a section's pages;
  a `MultiCriterionMenu` driving both a `Chart` (through `useAggregatedChart`) and a
  remote-mode `Table`, in `Tabs`. They are listed under the `pages` item. Only
  `page-detail` depends on it, since it uses `deriveEncoding`.
- **Registry examples — `@of <item>` header tag.** It attaches an example to an item's
  documentation (`meta.of`) without adding that item to its dependencies. Without it,
  the first `@item` still plays that role.
- **Documentation — Pages section and `<PagePreview>`.** Four pages (home, summary,
  section landing, detail) show the examples above full width, in a fixed-height frame
  that scrolls internally and keeps its own light/dark theme, with the code and install
  command folded below. A page whose frontmatter declares `layout: wide` hides the table
  of contents and widens the content column (`--docs-content-wide-max-width`).
- **`content` page type — written prose in Markdown or MDX.** A manifest node
  `{ "type": "content", "source": "pages/methodologie.md" }` renders the file at
  `config/content/pages/methodologie.md` under the node's `name` and `description`; a
  `{ fr, en }` map gives one file per locale, falling back to the default locale's.
  `.md` is CommonMark + GFM (tables, task lists, bare links); `.mdx` also accepts the
  components registered in `src/page-templates/components/ContentPage/contentComponents.jsx`,
  without import. Internal links are written as manifest paths and receive the page's
  locale; images from `public/` receive the deployment base path. The file is compiled
  server-side by `@mdx-js/mdx` (now a direct dependency, with `remark-gfm`), at build time
  under a static export. The schema rejects absolute paths, `..` and other extensions;
  `npm run validate:config` reports missing files, locale by locale.
- **`utils-i18n` — `localizePath(link, locale)`**, which mounts a manifest path under a
  locale (`'/a-propos'` → `'/fr/a-propos'`, `'/'` → `'/fr'`) and leaves external URLs,
  anchors and relative links untouched. Shared by the home page links and `content` pages.
- **`<Chart defaultZoom>` — initial zoom window.** `{ x?, y? }`, one spec per axis in data
  units: `[from, to]` (Date or ISO string on a date axis, number, category value; clamped
  to the domain, any order), `{ last: n }` or `{ first: n }` (the n last / first distinct
  values of the axis) — `defaultZoom={{ x: { last: 5 } }}` opens a curve on its 5 latest
  observations. Accepted on the principal axis of 1-D charts (x, or y for horizontal
  bars) and on both axes of a heatmap or density; `<MultiChart>` accepts `x` on a
  continuous axis. A malformed spec, or one on a non-zoomable axis, is ignored with a
  development warning. The zoom lands when the data arrives (`data=[]` while loading is
  fine), is applied again whenever the axis domain changes, and the value axis fits it
  like any zoom (`fitOnZoom`). The reset button still returns to the full view. Specs
  are resolved by the pure `resolveZoomSpec` (`features/chart/utils/zoomSpec.js`). New
  registry example `chart-default-zoom`.

- **`<Chart zeroBaseline>` — zero rule of the value axis.** `'auto'` (default) keeps the
  current rule: bars include 0, curves span their data. `true` always includes 0, curves
  too (a filled area then closes on 0 instead of the bottom of the plot). `false` uses the
  data extent, even for non-stacked bars: a series in billions that varies little is no
  longer flattened at the top of the plot, each bar rising from the domain bound closest
  to 0. Stacks always include 0. Line, bar and horizontal bar charts; forwarded to
  `<MultiChart>` for the shared y axis of a dataset list (no per-dataset override). The
  rule now lives in one pure function, `valueDomain` (`features/chart/utils/scales.js`),
  with `baselineValue` giving the bars' baseline. New registry example `chart-value-axis`.
- **`<MultiCriterionMenu baseFilter>` — latent filter and chained menus.** A filter passed
  in `baseFilter` is never displayed as a card, but it is joined with the cards and
  restricts the values every card offers. Its `connector` field picks the join —
  `base <connector> cards`, `AND` by default, or `OR`, `AND_NOT`, `OR_NOT` — and the card
  scopes follow the whole expression (`base OR (A AND B)` scopes A by `base OR B`; with
  `dependentValues={false}`, a card is scoped by the latent filter under `AND` / `AND_NOT`
  and unrestricted under `OR` / `OR_NOT`). It accepts the output of another
  `MultiCriterionMenu` (chaining: menu B fed with menu A's output, optionally spread with a
  connector: `{ ...outputOfA, connector: 'OR' }`), a root `FilterNode` `{ children }` or a
  leaf `{ criterion }`; a change of filter or connector re-emits immediately, compared by
  its JSON shape. `onChange` now also emits `structuredFilters`, the FilterNode to send to
  the API (`baseFilter <connector> cards`, the latent filter alone when the cards yield no
  filter); `criteria`, `tree` and `serial` still describe the displayed cards only, so the
  latent filter is not persisted through `defaultCriteria`. New pure functions in
  `filterEngine`: `asFilterNode(input, { dateOrder })` normalises any of these shapes into a
  root FilterNode (or `null`), `connectorOf(input)` reads its connector,
  `joinFilterNodes(connector, ...nodes)` joins root FilterNodes, each kept as a sub-group so
  that its `negate` and its connector precedence survive, and `andFilterNodes(...nodes)` is
  its `AND` shorthand. `scopeWithout` takes the latent filter as `{ base, connector }`.
  `IndicatorExplorer` reads `filter.structuredFilters` instead of converting `filter.tree`
  itself (same result without a latent filter). Without `baseFilter`, nothing changes.
  New registry example `multi-criterion-menu-base-filter`.
- **`<MultiCriterionMenu dependentValues>` — offered values follow the other criteria.** In
  a multi-criterion menu, each card now offers only the values the OTHER criteria still
  reach: the card is replaced by TRUE in the whole expression, which is then simplified with
  AND before OR (`A AND B` → scoped by B; `A OR B` → whole column; `A AND B OR D` → scoped by
  `B OR D`). Computed on the debounced criteria, by the new pure
  `scopeWithout(criteria, excludedId, { dateOrder })` of `filterEngine`; opening a menu sends
  no request while the scope is unchanged, and the previous list stays shown while a new
  scope loads. `dependentValues` defaults to `true`; `false` gives every card the values of
  the whole column. Nothing changes outside the multi-criterion menu: a standalone
  `CriterionMenu`, the table filters, a standalone `SelectMenu` or `ConstraintField` keep
  whole-column (or `scopeFilters`) values. `buildTree` leaves now carry the card's `id` when
  given.
  - *Categorical cards*: the value menu lists only the values held by the rows of the scope
    (e.g. `pays IN (…) AND continent = Europe` → the country menu offers European countries
    only), and its search runs inside it. A value already selected is never dropped nor
    invalidated when another card excludes it: it stays selected and is listed first,
    checked — under a new « Hors périmètre » group in grouped mode (label
    `selectMenu.outOfScope`) — which avoids criteria oscillating. An empty scope shows the
    menu's empty message, never the global options.
  - *Numeric/date cards*: only the slider track moves; the "out of bounds" validation, the
    calendar's selectable days and the step stay on the whole column, so editing one card
    never invalidates another. Unlike a menu, an empty scope falls back to the whole column.
  - New props: `SelectMenu` `scopeFilters` and `useSelectOptions({ scopeFilters })` (sent
    as `structuredFilters`, in the SWR key as JSON only when present — without it the request
    and the key are unchanged, so the cache stays shared); `useSelectOptions` also returns
    `baseValues`. Pass-through props: `CriterionMenu` / `ValueField` `valuesScope`,
    `ConstraintField` `trackScope` (track only, unlike `scopeFilters`). The
    `GET_SELECT_OPTIONS` / `GET_SELECT_OPTIONS_TREE` documents declare
    `$structuredFilters: FilterNode`, and the mock resolvers apply it with the evaluator of
    `getFieldStats`. New registry example `multi-criterion-menu-independent-values`.

- **`<Chart zMark="bubble">` — the third dimension as bubble size.** With a numeric `z`,
  `zMark` (`'density'` by default, rendering unchanged) can be set to `'bubble'`: one marker
  per row (per cell × hue series on two categorical axes) centered on (x, y), its AREA
  proportional to z; z ≤ 0 or null draws nothing, and a message replaces the plot when no
  z is positive. A single new kind `'bubble'` (`detectChart`) and mark
  (`marks/BubbleMarks/`); zoom, brush and minimaps follow the kind it replaces
  (`layoutKindOf`), bubble sizes never change with the zoom. New `SizeLegend`, tokens
  `--chart-bubble-max-radius`, `--chart-marks-bubble-*`, `--chart-size-legend-*`,
  `--chart-empty-message-color`, and the `chart.noPositiveZ` UI label. `planAggregation` /
  `useAggregatedChart` take `zMark`: categorical × categorical bubbles are aggregated by the
  API grouped by x, y and the hue columns. New registry example `chart-bubble`.
  `aggregationMode` now accepts `xType` / `yType` (needed for `'bubble'` only).

- **`<Globe arcHue>`: flow color and line style from hue keys.** `arcHue: string | string[]`
  names keys of the `arcs` objects. `arcHue[0]` picks the stroke color and `arcHue[1]` the
  dash style, with the same scales as `<Chart>`. The colors come from the categorical
  palette minus its three blue hues (navy, steel blue, slate), which blend into the ocean, so
  a category may not get the same color on a chart and on the globe. The chart's channel
  legend is shown beside the globe, laid out like on `<Chart>`: on the right by default, above
  it in expanded mode (new `expand` toolbar tool, `defaults.expanded`), and above it whenever
  the frame would get narrower than `--globe-frame-min-width` (22rem). Its titles come from
  `labels: { color?, style? }` (default: the key name), and hovering one of its items
  emphasizes the matching flows (new engine method `setArcHighlight`). The arc tooltip lists
  the hue values of the flow. New UI labels `globe.expand`, `globe.collapse`,
  `globe.noLegendToMove` and `globe.legend`, new registry example `globe-arc-hue`, and the demo
  `GLOBE_ARCS` gain `mode` / `kind` columns. Without `arcHue`, rendering keeps a single
  `--globe-arc` color.

- **`<Globe arcVariant>`: arrows, undirected lines or a decorative glow.** `'arrow'` (default)
  draws the arrows described below. `'line'` draws the same stroke without a head, for flows
  with no direction. `'glow'` keeps the look from before the arrows: a thin additive stroke
  (new token `--globe-arc-glow-width`, 1 px) growing brighter towards the destination, whose
  brightness follows `value`, with a bright comet when animated. Hue colors and dashes apply
  to all three. New registry examples `globe-undirected-flows` and `globe-glow-flows`.

- **`<Globe pointVariant pointPulse pointSize>`: point look and size.** `pointVariant`
  (`'badge'` by default, the current badge with its ring and the `iconFor` icon, or `'dot'`,
  a plain disc with a thin border and no icon) and `pointPulse` (the animated halo, `true` by
  default) combine into four looks. `pointSize` takes a diameter in px for every point, or the
  key of a numeric value: each point's AREA is then proportional to it, like the bubbles of
  `<Chart zMark="bubble">`, the largest one reaching the new `--globe-marker-max-size` token
  (34 px), and a point without a positive value is not drawn. A size legend (the chart's
  `SizeLegend`, titled by `labels.size`) then joins the legend, its values formatted in the
  new `locale` prop. New token `--globe-marker-dot-size` (10 px, default diameter of a dot),
  new registry example `globe-sober-points`.

- **Documentation — Colors, Typography and Spacing pages that read the global tokens.**
  `/design-system/colors`, `/design-system/typography` and `/design-system/spacing` show
  the semantic colour roles, the neutral, primary, status and data-viz ramps, a light/dark
  comparison, the type scale, weights and line heights, then spacing, radii, shadows,
  durations and easing, z-index and a composed card. No value is written in the pages:
  the plates (`src/features/docs/components/foundations/`, Server Components) import
  `docs/__tokens-global__.json`, and their colour swatches are `hsl(var(--token))`, so
  they stay right inside a frame with its own `data-theme`.

- **`<SelectMenu>` — `loading` and `error` props.** A caller that loads the static
  `options` itself passes its state: while loading, the list carries `aria-busy="true"`
  and shows `labels.loading` (« Chargement… ») when it has no option; on failure it shows
  `labels.loadError` (« Impossible de charger les options. »). With `fieldName`, both add
  to the state of the menu's own request. New `loading` and `loadError` keys in the
  `selectMenu` namespace of both dictionaries.
- **`<CriterionMenu>` / `<MultiCriterionMenu>` — `variablesLoading` and `variablesError`
  props.** They take the `loading` and `error` of `useVariableMetadata` and show them in
  the variable menu of every card. The `criterion-menu-basic` and
  `multi-criterion-menu-basic` examples pass them.
- **Registry example `select-menu-states`.** Two menus showing the loading and error
  states, each named by a `<label htmlFor>`.

### Changed

- **Documentation — examples and playgrounds follow the language of the page.** On /fr,
  previews and playgrounds show French wording, French separators, `DD/MM/YYYY` dates and
  weeks starting on Monday; on /en, English ones.
  - `<ComponentPreview>` and `<PagePreview>` render an example as
    `<Example locale dictionary operationLabels />`. `DocsLocaleProvider` receives the
    component namespaces of the dictionary and the operation labels.
  - Every example that renders a translatable component takes
    `({ locale, dictionary } = {})` and passes them on as the site does (`locale`,
    `labels={dictionary?.table}`, `uiLabels={dictionary?.chart}`, `formatsFor(locale)`…).
    Rendered without props, as installed, it keeps the English defaults. Its content
    (titles, data, navigation tree) is not translated.
  - A playground declares its language props in an `i18n` export. They are injected
    into the preview and left out of the generated code.
  - Date bounds of the date examples are timestamps (`new Date(2024, 0, 1).getTime()`),
    so their meaning no longer depends on the date order.
- **Documentation — every page exists in English.** The 41 pages of `docs/content/fr/`
  have their translation under `docs/content/en/`: /en no longer serves French pages
  behind the "not translated yet" banner. `npm run verify` now runs
  `build:docs-index --strict`, so a page added in French without its English version, or
  a dead internal link, fails the gate.
  - `<TokenCascade>` receives its text from the page (`levels`, `labels`) instead of
    writing French in the component.
  - The theme button of the preview frames names the themes in the page's language
    (« clair » / « sombre » on /fr), through `docs.frame.light` and `docs.frame.dark`.
- **`filterLabels` moves to `src/features/filter/utils/filterLabels.js`** and ships with
  the `filter` item instead of `pages`. Without a dictionary it returns `{}`, which leaves
  every filter control on its English defaults.
- **`connectorsFrom` accepts missing wording.** `connectorsFrom()` or
  `connectorsFrom(dictionary?.filter)` falls back on `AND` / `OR`.
- **Error and warning messages are in English.** The output of every script in
  `scripts/` (including `eject.js`, whose prompt is now `Continue? [y/N]`) and the
  runtime errors and warnings of `src/` (`throw`, `console.warn`, `console.error`, the
  errors of the mock API transport) were in French. A tool that matches one of these
  messages must be updated. Interface labels are unaffected: they come from the
  dictionaries.
- **Formatting conventions move to `src/utils/locale/`.** `FORMATS`, `formatsFor`,
  `intlLocaleFor` and `d3LocaleFor` live in `src/utils/locale/formats.js` and
  `src/utils/locale/d3Locale.js`. `src/i18n/formats.js` and `src/i18n/d3Locale.js` stay
  the entry point of application code: they re-export the same table and fall back on
  `site.defaultLocale`. A distributed component imports `@/utils/locale/…` and never
  `src/i18n/`.
- **`locale` of `<Table>`, `<TableFooter>` and `<SearchBar>` defaults to `'en'`**, the
  language of their default labels, instead of the site's default locale. A `<Chart>`
  or `<Globe>` without `locale` formats in English. The site passes `locale` everywhere:
  its rendering is unchanged.
- **Page templates receive `defaultLocale` and the content of `config/` as props.** The
  catch-all route passes them to every template. `defaultLocale` is the fallback of
  translated content and of the formatting conventions. `homeContent` is
  `config/content/home.json`, which `HomePage` resolves through
  `getHomeConfig(content, locale, defaultLocale)` (`getHeroConfig` and `getCardsConfig`
  also take the content first). `operationLabels` comes from
  `config/filter/operations.json`, already resolved for the locale; `IndicatorPage`
  forwards it to `IndicatorExplorer`. No template imports `config/`.
- **`src/i18n/` is an inventory unit, `i18n-app`, that is not distributed.**
  `build-inventory` scans it, with the components of `src/features/i18n/` that read the
  site configuration (`LocaleSwitcher`, `LocaleRedirect`, `LocaleProvider`). A
  distributed item that imported it would get an undeclared `registryDependency`, which
  `build:registry` rejects.
- **`nav-base.scss` moves from the `header-tokens` item to the `header` item.** It
  styles the navigation's role classes and only `<Header>` imports it; `header-tokens`
  holds variables and mixins only. A copy that installed `header-tokens` on its own to
  get these classes installs `header`.
- **`check:fonts` reports in English.** Its error messages, like those of
  `check:registry`, are written in English.
- **`theme` ships its init script.** The inline script that sets `data-theme` on `<html>`
  before the first paint moves from `src/app/layout.tsx` to the `theme` feature:
  `utils/themeInitScript.js` builds it from `THEME_STORAGE_KEY`, and the server component
  `<ThemeInitScript>` renders it. Render `<ThemeInitScript />` in the `<head>` of the root
  layout, with `suppressHydrationWarning` on `<html>`, instead of copying the script.
- **The site and the documentation are two surfaces, served one at a time.** Both live
  at the root of the URL space; the `SURFACE` environment variable picks the one Next
  serves, through `pageExtensions` (route files end in `.site.jsx` or `.docs.jsx` — see the
  `SURFACES` block of `next.config.ts`). The site is the default: `npm run dev` serves it
  at the root, `/fr/…` and `/en/…`, on port 3000, as `dev:api` / `dev:mock` do. The
  documentation moves to the new `npm run dev:docs`, on port 3001 — the same commands as
  in an ejected repository, where the site is all there is. `npm run build` now exports both
  surfaces — the documentation into `out/` (`npm run build:docs`, unchanged for GitHub
  Pages), the site into `out-site/` (`npm run build:site`). The static-export flag is
  renamed `STATIC_EXPORT` (was `DOCS_STATIC_EXPORT`), each surface has its own `distDir`
  (`.next-docs`, `.next`) and its own tsconfig (`tsconfig.docs.json`, `tsconfig.json`).
  In a working copy that ran the former `npm run dev`, delete `.next/dev/` once: its
  generated route types still declare the documentation's routes or `/demo/[locale]`,
  and fail the site's type check.
- **Playwright runs two projects**, `docs` (`e2e/docs/`, port 3100) and `site`
  (`e2e/site/`, port 3101), each with its own dev server building into its own
  `.next-e2e*` folder, so the suite runs next to open dev servers. Shared helpers stay in
  `e2e/helpers/`; site specs derive their pages from the manifest instead of hard-coding
  the demo tree. Snapshots are renamed after their project (`*-docs-win32.png`,
  `*-site-win32.png`), pixels unchanged.
- **`npm run eject` has a single mode and no longer moves folders.** It replaces the demo
  manifest with a minimal one — home and an "About" page of type `content`, whose two
  Markdown files explain how to write the next ones; the demo tree is kept as
  `config/site.config.example.json` — and removes the template's prose (now including
  `PROMPTS_*` and `DOCS_REFONTE_*` notes) and the whole documentation surface: the site's
  route files lose their `.site.jsx` suffix, the `SURFACES` block and the MDX loader leave
  `next.config.ts`, and `build` (server, with `start`) / `build:static` serve the site.
  **`--keep-docs` is removed** (the script now refuses it, and any unknown option, with an
  explanation): it kept a documentation built for a component library — registry, props
  tables, playgrounds — as a second surface to deploy. A project's own prose now belongs
  in the site, as `content` pages. The CI `eject` job runs `validate:config`, `verify`
  and the build of the ejected copy.

- **Default font: Inter, and components no longer impose any font.** The template's own
  application (`src/app/`) now uses Inter instead of Geist, loaded by `next/font/local`
  from `@fontsource-variable/inter` (weights 400–700, latin and latin-ext): no request to
  Google Fonts, the same typography with or without network access. The font is chosen in
  two non-distributed files only — `src/app/layout.tsx` (loading, `--font-inter` on
  `<html>`) and `src/app/globals.scss` (`--font-sans`, which Tailwind's preflight applies
  to `html`). Components, features and page templates declare no `font-family` any more:
  installed in a third-party site by the shadcn CLI, they take the host site's font.
  Digits that used to rely on the monospace font (table cells, legends, counters,
  AND/OR connectors, tooltips) now use `font-variant-numeric: tabular-nums`, so columns and
  values stay aligned. Text measured or drawn in JavaScript reads the computed font of the
  page (`measureText`, SVG export) instead of a hard-coded family.
- **Documentation code font: JetBrains Mono.** Loaded by `next/font/local` in the
  documentation layout only (`@fontsource-variable/jetbrains-mono`), exposed as
  `--docs-font-mono` and used for code blocks, inline code and token values. The template
  application never downloads it.
- **New guard `npm run check:fonts`** (part of `npm run verify`): fails when a file under
  `src/components/`, `src/features/` (except `docs/`), `src/page-templates/`, `src/hooks/`,
  `src/utils/` or `src/styles/` declares a `font-family` other than `inherit`, references a
  font token or family name, or hard-codes a font string in JavaScript.
- **`<Chart fitOnZoom>` — the value axis now fits the zoom by default.** When the
  principal axis (x, or y for horizontal bars) is zoomed and the value axis is not, the
  value axis is recomputed on the visible rows, with the same zero rule and rounded
  bounds: zooming into a quiet stretch of a series no longer leaves it flat. The fit lands
  when the brush is released or on each wheel step, never while dragging, and it does not
  create a value-axis selection (the reset button and the minimaps are unchanged).
  `fitOnZoom={false}` restores the previous behavior. `<MultiChart>`, which already fitted
  its y axis, now follows the same prop. Edge case of the same change: in `'auto'`, bars
  that are all negative now include 0 as their upper bound (they used to start from an
  off-plot 0), as `<MultiChart>` already did.
- **Globe flows are arrows by default.** The 1 px additive lines become solid ribbons of
  constant on-screen width with an arrow head at the destination, in both globe and flat-map
  modes (the former look remains available as `arcVariant="glow"`). The head stops at the edge
  of the destination badge (its `sizeFor` diameter, or `--globe-marker-size`) rather than
  vanishing under it, and the atmosphere glow is now drawn beneath the flows. `value` now
  drives the stroke width between the new `--globe-arc-width-min` / `--globe-arc-width-max`
  tokens (1.5 to 4 px, their mean when absent) instead of the opacity. The head size and the
  opacities are tokens too (`--globe-arc-head-length`, `--globe-arc-head-width`,
  `--globe-arc-opacity`, `--globe-arc-dimmed-opacity`, all in
  `src/features/globe/_tokens.scss`). On hover the arrow thickens and the other ones fade.

- **Flatter globe flows.** The arc height is now proportional to the chord between its
  endpoints (20 to 30 % of it, depending on `value`) instead of starting at 0.14 globe radius:
  short flows such as Paris–Frankfurt no longer loop high above the map, and flows leaving the
  same hub no longer tangle. On the flat map the height is also lifted less (×0.8 instead of
  ×1.7), so flows bend about half as much as on the globe. Long flows keep their height.

- **Globe flows now start static** (visible default change, formerly `defaultArcsDynamic`,
  now `defaults.arcsDynamic`, which defaults to `false`). The toolbar button still animates
  them. Pass `defaults={{ arcsDynamic: true }}` to restore the previous behaviour. The
  animation is now a plain opacity modulation along the stroke.

- **Palette and line-style scales promoted to `src/utils/encoding/scales.js`.** `PALETTE`,
  `SEQUENTIAL`, `LINE_STYLES`, `colorScale`, `styleScale` and `distinctVals` moved out of
  `src/features/chart/utils/encoding.js`, since the globe is a second consumer.
  `@/features/chart` still re-exports them, so its public API is unchanged. Code that imported
  them from `@/features/chart/utils/encoding` directly must import them from
  `@/utils/encoding/scales` instead. `npm run check:palette` now reads the new file.
  `colorScale` takes an optional second argument, the colors to cycle through. Likewise,
  `D3_SYMBOL` and `markerPath` moved to `src/utils/encoding/markers.js`.

- **Chart channel legend promoted to `src/components/legend/`.** `ChannelLegend` and
  `LegendGlyph` moved out of `src/features/chart/components/ChartLegend/`, since the globe
  is a second consumer (new registry units `channel-legend`, `legend-glyph`, `legend-tokens`).
  Rendering is unchanged, but the classes and tokens lose their `chart-` prefix:
  `.chart-legend*` becomes `.legend*` and `--chart-legend-*` becomes `--legend-*` (in
  `src/components/legend/_tokens.scss` and `_colors.scss`), also for `SequentialLegend`,
  `SizeLegend` and `MultiLegend`. Only `--chart-legend-right-*` and the `.chart-legend-top` /
  `.chart-legend-right` frame areas keep their names. Overrides of the old tokens must be
  renamed.

- **`<Globe>` API aligned on `<Chart>` (breaking).** Migration:
  - the seven `default*` props become one `defaults` object keyed like the toolbar tools:
    `defaultMode` → `defaults.mode`, `defaultAutoRotate` → `defaults.rotate`,
    `defaultWheelZoom` → `defaults.wheelZoom`, `defaultShowPoints` → `defaults.points`,
    `defaultShowArcs` → `defaults.arcs`, `defaultTooltips` → `defaults.tooltips`,
    `defaultArcsDynamic` → `defaults.arcsDynamic`, plus the new `defaults.expanded`;
  - the interface wording moves from `labels` to `uiLabels`, and `labels` now titles the
    data (`{ color, style, size }`), replacing `arcHueLabels`. The `globe.flowsLegend` UI
    label becomes `globe.legend`;
  - `sizeFor` is removed: use `pointSize` (a number of px, or a key for an area proportional
    to a value). The demo accessor `pointSize` of `sources/demoData.js` is removed and
    `GLOBE_ARC_HUE_LABELS` becomes `GLOBE_LABELS`;
  - the `toolbar` keys gain `'expand'`, in a fourth group of its own (greyed out when there
    is no legend).

- **`<Globe>` markup.** The root `<figure>` now has the `globe` class and lays out the frame
  and the legend; the `.globe-frame` panel (border, space background, `height`) is a `<div>`
  inside it. A `className` passed to `<Globe>` still lands on the root.

- **Shared toolbar tool `expandTool`** (`src/components/toolbar/tools.js`), used by the chart
  and the globe, with the new `ExpandIcon` / `CompressIcon` icons; the chart's `Expand` /
  `Compress` entries of `ToolIcon` are gone. Rendering unchanged.

- **`SizeLegend`, `useCssLength` and `measureText` promoted.** `SizeLegend` moved to
  `src/components/legend/SizeLegend/` (new registry unit `size-legend`) with its reference
  values (`bubbleLegendValues` of `utils/bubble.js` becomes `sizeLegendValues`),
  `useCssLength` to `src/hooks/cssLength/` (`hooks-css-length`) and `measureText` to
  `src/utils/text/` (`utils-text`; the chart's `utils/measureText.js` re-exports it). The
  size legend classes and tokens lose their `chart-` prefix (`.chart-size-legend*` →
  `.legend-size*`, `--chart-size-legend-stroke(-width)` → `--legend-size-stroke(-width)`),
  and the scale values of the sequential and size legends share `--legend-value-font-size` /
  `--legend-value-color` (formerly `--chart-seq-scale-font-size` / `--chart-seq-scale-color`).

- **Chart dodge geometry shared.** Violins and bubbles dodge their series through
  `utils/dodge.js` (`dodgeScale`, `dodgeSlot`); rendering unchanged.

- **`LanguageSwitcher` flags fall back local file → flagcdn.com → country code.** `flagSrc`
  may now return `string | string[] | null`; `<FlagChip>` tries each candidate on load
  failure. The new default `defaultFlagSrc` returns `[/flags/<iso2>.svg, flagcdn.com URL]`.
  A single-string `flagSrc` behaves as before. The eight `public/flags/*.svg` now ship with
  the `language-switcher` registry unit; the `language-switcher-local-flags` example became
  "remote flags only" (`flagSrc={flagCdnSrc}`).

- **`npm run build:tokens` writes `docs/__tokens-global__.json`** — committed, no
  timestamp — limited to `src/styles/globals/primitives/`, `src/styles/globals/tokens/`
  and `typography.scss`: each token with its file, kind, declared value, light and dark
  literals (dark only when it differs) and derivation chain for each theme. The script
  still scans every token file of `src/` for conflicts, and `--strict` still fails on one.

### Removed

- **The `@visx/clip-path` and `@visx/group` dependencies**, imported nowhere.

- **The `/demo` URL prefix.** The site is served at the root of its own surface; the
  template's `/demo/…` links have no replacement on the documentation server. With it go
  the "Démonstration" link of the documentation header, the two-entry-point 404 (one
  link back to the root now, `notFound.entryPoints` removed from the dictionaries) and the
  template's `prebuild` and `start` scripts — both builds are static exports, and
  `npm run eject` restores `start` with a server build.

- **`--font-sans` and `--font-mono` are no longer declared by `tokens-global`**
  (`typography.scss`). They overrode the font of any host site using Tailwind. If your own
  styles read `var(--font-mono)` to get a monospace font, declare the token yourself; the
  template's own fonts moved to `src/app/` (not distributed). The `geist` package is
  uninstalled, and with it `--font-geist-sans` / `--font-geist-mono`.

- **The documentation's Tokens reference page**, its `<TokenReference>` component and
  `public/tokens.json`, which only that page read. The Colors, Typography and Spacing pages
  replace it for the global tokens; feature and component tokens are read in their
  `_tokens.scss` / `_colors.scss` files.

### Fixed

- **The last French fallbacks of the components are English.** Without wording, the
  connectors of `<MultiCriterionMenu>` read `AND` / `OR` (was `ET` / `OU`), the
  confidence-interval legend reads `Interval`, the drag bar of a chart is named `Cursor`,
  and the minimap toggle reads `Collapse the minimap` / `Expand the minimap`. The toggle
  takes its wording from `uiLabels.expandMinimap` and `uiLabels.collapseMinimap` of
  `<Chart>` (keys already in the `chart` namespace).
- **`<Table>` reads the dates of `defaultFilter` in the order of its `locale`.** The
  static filter engine read `DD/MM/YYYY` whatever the language; `deriveFiltersFromDefault`,
  `evalFilterNode` and `evalCriterion` now take a `{ dateOrder }` option, which
  `useDataTableState` fills from `formatsFor(locale)`. The table and the filter menu
  agree on `01/02/2024`.
- **`chart`, `globe`, `header`, `table` and `pages` install on their own.** They
  imported `src/i18n/` (`DEFAULT_LOCALE`, `intlLocaleFor`, `formatsFor`, `d3LocaleFor`),
  which no registry item ships: an install outside this repository had broken imports.
  They now import `utils-locale` or receive the default locale as a prop.
- **`pages` no longer ships `config/content/home.json` and `config/filter/operations.json`.**
  `shadcn add pages` overwrote the installing site's own files with the template's.
- **Registry examples install on their own.** 29 examples imported a module that their
  `@item` lines did not install: the `@/components/ui` and `@/components/icons` barrels,
  `src/i18n/`, `config/site.config.json`, `config/filter/operations.json` or a page
  template. They import each component by its own path, declare `icons`, `pages` or
  `utils-locale` where they use them, and the header examples carry their own navigation
  tree.
- **`<MultiChart>` formats in its `locale`.** A `<Chart>` given a list of datasets
  formatted its axes, the height estimate of its x axis and its tooltip in French,
  whatever the `locale`.
- **`<SearchBar>` suggests as soon as its index arrives.** Letters typed while the index
  was loading produced no suggestion until the next keystroke.
- **`npm run build:inventory` no longer reports `d3-time-format` as an orphan
  dependency.** Its only importer, the d3 locale module, was outside the scanned roots.
- **`<MultiCriterionMenu>` accepts `lockedVariables` before the variable metadata.** A
  locked card mounted while `variables` is still empty is completed when the metadata
  arrive: type, operation (the locked one, else the first allowed) and default value,
  followed by one `onChange` emission. A value already entered is kept, and a new
  `variables` array with the same content changes nothing. The menu no longer needs to
  wait for the metadata before mounting.
- **`<CriterionMenu>` emits the type of the column.** Every criterion passed to
  `onChange` carries the `typeFamily` and `isCategorical` of its variable's metadata,
  even when the parent passed a criterion without them or with stale ones. A numeric or
  date value of such a criterion was converted as text when building the API filter: a
  number was sent as a string, a date was not turned into ISO, and a numeric range was
  dropped. A `<MultiCriterionMenu>` card seeded through `defaultCriteria` without a type
  gets it from its first edit.
- **The filter menus follow their `labels` down to every control.** `<CriterionMenu>`
  and `<MultiCriterionMenu>` forward the object to their variable, operation, value and
  connector menus and to the numeric, date and calendar fields: `labels` accepts the keys
  of `<SelectMenu>`, `<ConstraintField>`, `<TypeAwareInput>` and `<CalendarMonth>`
  alongside its own. The site passes them all, so `/en` no longer shows « Aucun
  résultat », « Ouvrir la liste » or « Hors de … ».
- **Hard-coded French texts of the filters and the table.** New label keys: `valid`,
  `invalid`, `chooseVariableFirst` and `maxCriteriaReached` (`{max}`) for the filter
  menus; `rowCountFiltered` and `valueCount` for `<Table>`. The row, column and value
  counters agree in number and use the locale's thousands separator.
- **`select-menu`, `constraint-field`, `filter` and `table` install every module they
  import.** `useFieldMetadata`, `useFieldStats`, `copyToClipboard` and `highlight` belonged
  to no registry item, so these items installed with a broken import. They now depend on
  the new items listed under *Added*.
- **`icons` — `<ClearIcon>` loads its stylesheet.** Its `clear-icon--*` classes (sizes,
  colors, `--hoverable`, `--active`) had no effect.
- **Registry items no longer rely on the application's `.sr-only` class.**
  `<SizeLegend>`, `<ThemeToggleButton>`, `<TopbarToggleButton>` and `<NavTrigger>` hide
  their screen-reader text with a class of their own (`.legend-size-values`,
  `.theme-toggle__label`, `.topbar-toggle-label`, `.nav-trigger-label`) built on the
  `visually-hidden` mixin of `tokens-global`. Installed on their own, they no longer show
  that text in clear, and `theme` and `header` no longer emit a global `.sr-only` rule.
- **`icons` — `<SunMoonIcon>` is painted with `currentColor`.** It read the
  `--theme-toggle-icon(-hover)` tokens of the `theme` feature and targeted a parent
  `.theme-toggle`; the container now sets `color`, at rest and on hover/focus, like for
  every other icon. The corner toggle of the documentation's preview frames follows its
  own colors as a result.
- **`theme` — the toggle has a size of its own.** `--theme-toggle-size` was derived from
  `--header-control-size`, a token only the `header` feature defines: installed alone,
  the button lost its size (the documentation's header showed it at its icon's 24px on
  every page that loads no `<Header>`). It now comes from the spacing scale (1.75rem, 1.25rem below
  the medium breakpoint); `header` overrides it on `.primary-header` (`Header.scss`) from
  `--header-control-size`, so the header's alignment is unchanged.
- **`<Header>` — the logo no longer collapses to zero width** in a narrow top bar. The
  global `img { max-width: 100% }` reset let the logo shrink to nothing; the logo and its
  link no longer shrink, the navigation gives way.
- **Registry descriptions of `theme` and `footer`** describe what the items install:
  `theme` lists its init script, `footer` a logo link and a copyright line (it has no
  link columns).
- **`<Tooltip>` — keeps the trigger's own `aria-describedby`.** The bubble id is appended
  to the one the child already carries instead of replacing it.
- **`<ChannelLegend>` — keyboard focus highlights like hover.** `onHover` is also called
  with `(key, group)` on focus and `(null, group)` on blur, so the Chart and Globe legends
  isolate a series from the keyboard.
- **`<ToolbarButton>` — tooltip shown on `:focus-visible`.** It is hidden from assistive
  tech (`aria-hidden`), the button's `aria-label` already carrying `label`.
- **`<LinkCard>` — the image is decorative by default.** `alt=""` instead of the title,
  which the link already announces; use the new `imageAlt` for an informative image.
- **`<VisuallyHidden>`, `<SkipLink>`, `<Hero>`, `<StatCard>`, `<TabList>` — caller props
  compose instead of replacing.** `VisuallyHidden` appends the caller `className`;
  `SkipLink` calls the caller `onClick` first and skips the focus move if it calls
  `preventDefault()`; `Hero` merges `style` after `--hero-bg-image`; `StatCard` and
  `TabList` call the caller `onKeyDown` (and `onKeyUp` for `StatCard`) before their own
  keyboard handling, which `preventDefault()` disables.
- **`<CalendarMonth>` — Home/End follow `firstDayOfWeek`.** The column of the focused day
  is counted from the first day of the week of the locale, so with the default Monday
  start Home goes to Monday and End to Sunday (they went to Sunday and Saturday). Both
  stay within the displayed month and its selectable days.
- **`<CalendarMonth>` — the focus no longer gets lost past `maxDate` (or before
  `minDate`).** The tab stop of the grid is always a selectable day of the displayed
  month, so Page Down into a month that ends at `maxDate` no longer leaves a grid with no
  tabbable button. A month entirely out of bounds can no longer be reached: the
  previous/next buttons are `disabled` (still rendered), Page Up/Page Down do nothing
  there, an arrow key that reaches an out-of-bounds day keeps the focus in place, and
  the out-of-bounds months of the month selector are `disabled`. Choosing a year in
  which the displayed month is out of bounds moves it to the nearest allowed month. A
  parent that displays a month with no selectable day anyway gets a grid that takes the
  tab stop itself, so Page Up/Page Down can still lead out of it.
- **`<TypeAwareInput>` — the two months of a date range stay consecutive.** Going back
  from January with the left chevron left the right calendar on the wrong month, and
  changing the right calendar's month or year did not move the left one. Only the first
  month is stored now and the second is derived (+1), kept inside `minDate`/`maxDate`
  when they allow two months.
- **Documentation: Markdown tables rendered as plain text.** The MDX loader of the
  documentation had no `remark-gfm`, so every `| a | b |` table of `docs/content/` came
  out as a paragraph of pipes (installation commands, page types, tokens, API guides…).
  `next.config.ts` now adds `remark-gfm` next to `remark-frontmatter` — the same two
  plugins as `content` pages of the site — and the tables get the `api-table` style.
- **Repository: `.playwright-mcp/` is ignored and no longer tracked.** Screenshots,
  accessibility snapshots and console logs written by an agent's visual checks had been
  committed; the folder is now in `.gitignore`, and `npm run eject` skips it when it
  scans the repository.
- **Chart: stale zoom selection after a data change.** A brush or wheel selection of
  `<Chart>` / `<MultiChart>` was never reset when `data` changed: after a filter (e.g. in
  `IndicatorExplorer`), a selection outside the new domain could leave the plot empty.
  The selection is now re-seeded whenever the base domain of its axis changes — back to
  the full view, or to `defaultZoom` when set. A new `data` array with the same domain
  keeps the user's zoom.
- **Chart: date tick labels one month off.** Date axes of `<Chart>` / `<MultiChart>` used a
  local-time scale while their labels are formatted in UTC: outside UTC, the tick of
  September 1st (local midnight) printed « août ». Date axes now use `scaleUtc`, so ticks
  and labels agree with the plotted points.
- **Chart: value axis glued to the plot frame.** The value axis (y; x for horizontal
  bars) now keeps a 5 % headroom on each free side (`VALUE_AXIS_PADDING`, `padding` of
  `valueDomain`), so extreme points no longer sit on the frame when `.nice()` lands
  exactly on them — typical of a zoom-fitted window (`defaultZoom`, brush). A side
  anchored at 0 is never padded, and padding never crosses 0.
- **Docs: zero-baseline example.** `chart-value-axis` drew a filled curve (years detected
  as numbers), for which `'auto'` and `false` are identical; the year is now declared
  categorical through `fields`, so the example shows bars as described. A second row
  shows a curve with `zeroBaseline` (axis from 0, area closed on 0) next to the default
  (data extent).
- **Sidebar: resizing now moves the header.** The custom width is held by
  `NavigationProvider` on a `display: contents` shell shared by the sidebar and the
  header bar, so the trigger and the page title follow the sidebar edge (they stayed at
  the default width before). The sidebar title and group labels are truncated with an
  ellipsis instead of overflowing a narrow sidebar.
- **Sidebar: click outside closes it.** A `mousedown` outside the open sidebar closes it
  (and announces it); the header trigger, now linked by `aria-controls`, is excluded.
- **Sidebar: ancestor groups no longer look like the current page.** A group that
  contains the current page gets a toned-down active state (alpha of background and
  border, `--sidebar-group-ancestor-alpha`, 0.4), applied to its header AND its chevron
  as one pill; a group that is itself the current page keeps the full active state.
- **ConstraintField: first move on an empty range.** With an empty bound, moving the
  other thumb (drag, rail click, keyboard) copied the moved value onto both bounds. An
  empty bound now stands at the end of the track where its thumb is drawn (`trackMinN`
  for the low bound, `trackMaxN` for the high one), so the first move emits a complete,
  valid range `[v, max]` or `[min, v]` — numeric ranges and date ranges (`"A → B"`)
  alike. The rail click picks the nearest thumb from these drawn positions, and the fill
  joins the two thumbs as drawn.
- **ConstraintField: translatable out-of-bounds message.** The « Hors de … » message was
  hard-coded in French and printed raw numbers. It is the new `outOfBounds` label
  (`'Hors de {range}'`, in the `constraintField` namespace of both dictionaries); numbers
  in `{range}` follow `intlLocale` (`Out of 0 – 10,000` in English), dates `dateOrder`.
- **End-to-end: docs frame captures independent of the prose above them.** A preview
  frame sat at a fractional offset set by every paragraph before it, so editing the text
  of a page could change its reference image by one pixel of height or by the
  anti-aliasing of a whole column, and fail the visual test of a component that had not
  changed. Frame captures now go through `expectFrameScreenshot`
  (`e2e/docs/helpers/previewFrame.ts`), which takes the content preceding the frame out of
  the flow and scrolls back to the top before capturing: the frame sits right under the
  docs chrome, at the same position on every page. The references of the docs frames are
  regenerated.
- **`<SelectMenu>` — the list closes when the focus leaves the menu.** Tab, Shift+Tab or
  a focus moved by a script closed nothing: only Escape, a click outside or a single
  selection did. The list now closes as soon as the focus goes outside the field and the
  list, without holding back Tab. A click in the list keeps the focus in the input, so it
  still selects before anything closes.
- **`<SelectMenu>` — loading no longer reads as « Aucun résultat ».** The menu ignored
  the loading state of its own request and showed the empty message until the options
  arrived (or forever, on failure). It now shows « Chargement… » then the options, or an
  error message; the schema request that decides the grouped mode counts as loading.
  During a search, the previous options stay listed under `aria-busy`.
- **`<SelectMenu>` — an external `<label>` names the field.** The input always carried an
  `aria-label` (« Filtrer les options »), which hid the `<label htmlFor={id}>` of the
  caller. The name now comes from `aria-labelledby`, then `aria-label`, then — with an
  `id` — the caller's label, the generic wording last. The Variable and Operation menus
  of `<CriterionMenu>` pass their row label as `aria-label` when `showLabels` is off, and
  the step number of a visible row label is `aria-hidden` (the name is « Variable », not
  « Variable1 »); the measures menu of `IndicatorExplorer` is named by its visible label.
  The categorical value menu of `<CriterionMenu>` is named by its row label (« Valeur »,
  not « Filtrer country »), and the connector select of `<MultiCriterionMenu>` by the new
  `connector` key of its `labels` (« Connecteur logique », in the `filter` namespace of
  both dictionaries).
- **`<SelectMenu>` — Enter on a tag's remove button removes the tag.** With the list open,
  Enter selected the highlighted row instead; arrows and Enter now drive the list from the
  input only.

## [0.2.0] - 2026-10-20

This release moves the template onto the **0.3.0 contract of the API**
(`dashboard-template-api`) and contains breaking changes for anyone who
copied the template, or installed registry items, before it. Read
[Breaking](#breaking) and [Migrating from 0.1.0](#migrating-from-010) first.

### Breaking

Grouped by the step of the API migration that introduced them (F1 to F7).

- **F1 — pinned schema.** `scripts/schema.graphql` is now a generated copy of
  the API's SDL, written by `npm run sync:schema` from the release pinned in
  `PINNED_REF` (`scripts/sync-schema.js`), never edited by hand. It replaces
  the hand-maintained copy; `npm run check:gql` and the mock server
  (`npm run mock:api`) read it, so a stale copy now fails `verify` instead of
  passing silently.
- **F2 — metadata, types, operations, headers.**
  - Field metadata is `camelCase`: `sql_type`, `is_categorical`,
    `is_primary_key` became `sqlType`, `isCategorical`, `isPrimaryKey`;
    `python_type` is gone. New fields: `typeFamily`, `filterOperations`, `unit`,
    `displayFormat`, `labelFor`, `labelFields`, `parentName`,
    `defaultAggregation`.
  - Components route on the **type family** (`INTEGER`, `NUMBER`, `DATE`,
    `TIMESTAMP`, `TEXT`, `BOOLEAN`, `OTHER`), never on the SQL type. Criteria
    carry `typeFamily` / `isCategorical` instead of `sql_type` /
    `is_categorical`; the per-SQL-type operation tables are removed from
    `filterTypes.js`.
  - Filter operations are the API's `FilterOperation` enum values, **upper
    case** (`EQ`, `GTE`, `BETWEEN`, `IN`, `BEFORE`…). A lower-case starting
    criterion (`'between'`) is no longer recognised.
  - `config/filter/operations.json` holds **labels only**, keyed by enum value
    (a string, or a `{ fr, en }` map). It used to list the operations offered
    per SQL type; that list now comes from each column's `filterOperations`,
    narrowed to what its input widget can edit (`resolveOperations`).
  - `CriterionMenu` / `MultiCriterionMenu`: the `operationsByType` prop is
    replaced by `operationLabels`.
  - The GraphQL transport no longer sends `X-Catalog-Id` / `X-Schema-Id`:
    `catalog` and `schema` are query arguments only, and `request(document,
    variables)` loses its third `headers` argument. The API's CORS does not
    allow those headers; sending them failed the browser preflight.
  - Documents changed: `getCatalogSchema` and `getFactTableWithMetadata` select
    the new `Metadata` fields, and `getFactTableWithMetadata` returns `fields`
    next to `columns`, so `useFactTableWithMetadata` makes one request instead
    of two parallel ones.
- **F3 — filtering is done by the API.** The dashboard filter is sent as a
  `FilterNode` (`structuredFilters`) built by `toFilterNode`, and the table's
  column filters as `IN` leaves (`columnCriteria`, combined by `andNodes`).
  `getFactTableWithMetadata` takes `structuredFilters`; the client-side
  `evalFilterNode` is no longer used on API data (it still filters static
  `data`). Copied query snippets match the table's real request and carry no
  `Authorization` header — the API has no authentication.
- **F4 — options, bounds, totals.** `getGroupedSelectOptions` no longer exists:
  grouped menus use `getSelectOptionsTree`, and the grouped mode is deduced
  from `Metadata.parentName` (`groupField` only forces it). Slider bounds
  (`useRangeBounds`) and the page indicators read `getFieldStats`;
  `metadata.extents` only covers the current page. Row totals use
  `metadata.total`, not `count`. The two shared field hooks (`useFieldMetadata`,
  `useFieldStats`) live in `src/hooks/`.
- **F5 — exports.** Backed by the API (remote table mode with
  `NEXT_PUBLIC_API_URL` or `queryHint.apiBase`), the CSV and Parquet buttons
  download the whole filtered dataset through `/api/export` instead of the
  loaded rows. Without the API, CSV exports the loaded rows and the Parquet
  button is hidden unless `onExportParquet` is given.
- **F6 — one source of types and formats.** `<Chart>` takes `fields` and types
  each described column from its `typeFamily` (value sampling is skipped for it);
  axes and tooltips follow `displayFormat` and `unit`. `<Table>` formats numeric
  cells the same way and gains `codeLabels`. A single formatter
  (`src/utils/format/formatValue.js`) serves both. Charts no longer need a
  hand-written `format={{ y: '.1f' }}`.
- **F7 — server-side aggregates.** Grouping charts (bars, horizontal bars,
  heatmap, lines) are drawn from `getAggregates` over the whole filtered dataset,
  with each measure's `defaultAggregation`, instead of from the loaded page of
  rows. On raw rows, grouped marks reduce with `defaultAggregation` and use the
  mean when it is missing — before, always the mean. `<Chart>` gains `aggregate`
  (data already aggregated: never re-aggregate); `useAggregatedChart` /
  `useAggregates` fetch and map the result.

### Migrating from 0.1.0

For a repository created from the template (*Use this template*) before this
release. Work on a clean tree and review each diff.

1. **Take the contract first.** Run `npm run sync:schema`, then
   `npm run check:gql`: it lists every GraphQL document that no longer
   compiles. Take `scripts/sync-schema.js` and `scripts/schema.graphql` as they
   are.
2. **Documents and transports.** Replace `src/lib/api/documents/` and
   `src/lib/api/transports/` (graphql, mock, `mockResolvers.js`) and
   `src/lib/api/fixtures/`, and update `src/lib/api/client.js` (`request` takes
   no headers). If you added documents or fixtures of your own, rename their
   fields to `camelCase`, drop the headers, and give your fixtures `typeFamily`
   and `filterOperations` (`fixtures/metadata.js` replays the server's
   derivation).
3. **Filter module.** Take `src/features/filter/utils/filterTypes.js`,
   `filterEngine.js`, `sources/useVariableMetadata.js` and the two menus, and
   replace `config/filter/operations.json` — if you customised its wording, move
   your labels onto the enum keys (`EQ`, `GT`, `BETWEEN`…); the per-SQL-type
   lists are dropped.
4. **Data hooks and components.** Take `src/features/chart/`,
   `src/features/table/`, `src/hooks/` and `src/utils/format/`, and
   `src/components/filter/` (`SelectMenu`, `ConstraintField`).
5. **Your own code.** `operationsByType={…}` → `operationLabels={…}`;
   `sql_type` / `is_categorical` → `typeFamily` / `isCategorical`; lower-case
   operations → upper case in initial criteria and `defaultFilter` seeds; remove
   `evalFilterNode` filtering of API rows and pass `structuredFilters` to the
   hooks; pass `fields` to `<Chart>` and drop the `format` you wrote only to
   format a measure; call `getSelectOptionsTree` instead of
   `getGroupedSelectOptions`.
6. **Registry installs.** Re-run `npx shadcn add …/r/<item>.json` for `filter`,
   `table`, `chart` and `api-client` on a clean tree, and review the diff.
7. Run `npm run verify`.

The full walkthrough, with the before/after table, is in *Brancher l'API
GraphQL → Migrer depuis la version précédente*
(`docs/content/guides/api-graphql.mdx`).

### Added

- **API pinning** — `npm run sync:schema` and the `API_SCHEMA_REF` /
  `API_SCHEMA_PATH` / `API_SCHEMA_REPO` variables, documented in the API guide.
- **Aggregates and statistics** — `getAggregates` (`useAggregates`,
  `useAggregatedChart`), `getFieldStats` (`useFieldStats`) and
  `getSelectOptionsTree` documents, with mock resolvers that also run behind
  `npm run mock:api`.
- **Table** — remote mode (`columnFilters` / `onColumnFiltersChange`), full
  dataset export, `codeLabels`.
- **Registry examples** — `table-code-labels` and `chart-aggregated`; `table-api`
  shows the remote mode and the full export, `chart-api` the `fields` path.
- **Documentation** — the *Chart*, *Table*, *Filter* and *Page indicateur* pages
  are written (they were placeholders).
- **Language switcher** — `LanguageSwitcher`, a flag button opening a listbox
  of languages (ARIA *Collapsible Dropdown Listbox*: arrows, Home/End, Escape
  returning focus to the button). It knows nothing about the site's i18n —
  languages, current value and labels arrive as props — so it installs alone
  from the registry (`language-switcher`). Its flag image falls back to the
  country code when it fails to load. The header mounts it through
  `LocaleSwitcher`, an adapter that maps `site.locales`, the current
  dictionary and a path-preserving navigation onto those props. No label or
  `aria-*` string is hardcoded in French any more: the remaining ones were
  moved to the dictionaries (`npm run check:i18n` lists what is missing).
- **Eject** — `npm run eject` detaches a repository created from the template
  from its documentation: the manifest-driven application is lifted from
  `/demo` to the root and the whole documentation surface is removed
  (`--keep-docs` keeps it under `/docs`, reduced to a skeleton; `--dry-run`
  previews). It also removes what only concerns the template (changelog,
  contributing guide, work notes), requires a clean git tree, runs every
  replacement as a dry pass first and fails loudly when an expected string has
  disappeared. A CI job (`eject`) runs it on a copy, then lints, tests and
  builds the result. See `docs/content/introduction/installation.mdx`.
- **Search** — navigation nodes accept an optional `keywords` list in
  `config/site.config.json`: terms a page must be found under without them
  appearing on screen (acronyms, former names, another trade's vocabulary).
  Plain array for terms that don't translate, locale map otherwise — the same
  duality as `name` and `description`.
- **Search** — suggestions now show the page's breadcrumb next to its title,
  so pages that share a name (three "GDP" under three countries) are told
  apart at a glance.

### Changed

- **Navigation** — the layout (horizontal top bar or collapsible sidebar) is
  derived from the depth of the navigation tree, and an internal node can be
  either a link or a folder.
- **Pages** — the per-URL page modules became `src/page-templates/`: one
  template per manifest node `type`, registered in `src/config/pageTypes.js`.
- **Next.js 16** — dependency update; the dev server was made to start
  reliably and the Windows path pitfalls are documented.
- **Search** — the matcher went from one contiguous substring in one field to
  all query terms, each matched by word prefix, each in whichever field suits
  it: "gdp france" now finds the page, which it could not before. Fields are
  weighted (title > keywords > breadcrumb > description) and results ranked by
  score, then by tree depth. Elision and hyphens are handled by tokenisation
  (`l'emploi`, `Bouches-du-Rhône`), on top of the existing case and diacritics
  folding.
- **Search index** — entries gained `breadcrumb` (ancestor labels) and a
  populated `keywords`; `flattenNavigation` now returns `ancestors` alongside
  `depth`. Re-run `npm run build:search` (already wired into `dev` and
  `prebuild`).

### Fixed

- **Dark theme** — the page background is applied in dark mode, contrasts meet
  WCAG AA, and the preview theme renders identically across hydration.
- **Layout** — pages no longer scroll horizontally on narrow viewports.
- **Demo** — the home page has real content and only the current page is
  marked as current.
- **End-to-end suite** — stabilised, and its reference snapshots refreshed.

## [0.1.0] - 2026-08-09

Initial public release (first tagged as 1.0.0; the project stays in 0.x, so any
breaking change from here on is a minor version). Entries are grouped by feature area rather than by
commit, matching the order the template was built in (`qb-header-migration`
→ `qb-globe` → `qb-templatization`).

### Added

- **Navigation** — header combining a search bar and light/dark theme toggle
  with a nav tree driven by `config/site.config.json`; renders as a
  horizontal top bar for shallow trees or a collapsible sidebar for deeper
  ones, with no code changes required to restructure pages.
- **Filtering** — `CriterionMenu` / `MultiCriterionMenu` filter builder:
  variable select, operator select (greater/less/equal for numeric and date
  variables, "in" for categorical ones), and a value input that adapts to
  the variable's type (text, date picker, or select). Constraints combine
  with parentheses and logical connectors and compile to GraphQL variables.
- **Charts** — a single `Chart` component that picks its mark type (scatter,
  line, bar, heatmap, violin, 2D/3D) from the types of the variables mapped
  to `x`/`y`/`z`/`hue`; includes axes/legend, a minimap with brush and zoom,
  and a shared toolbar.
- **Table** — `DataTable` with per-column filter popovers, chip row, CSV
  export, and the same toolbar shared with `Chart`.
- **Tabs** — accessible, keyboard-navigable tabs with roving tabindex and
  overflow handling.
- **Cards** — `LinkCard`, `StatCard`, `StatBadge` and trend/format utilities
  for KPI displays.
- **Globe** — an interactive Three.js globe (arcs, markers, tooltips) that
  follows the active theme and disposes its GPU resources on unmount.
- **GraphQL API layer** (`src/lib/api`) — a single injectable client with two
  transports (real GraphQL endpoint / local mock fixtures), selected by
  `NEXT_PUBLIC_API_URL`; data-source hooks are identical in both modes.
- **Site manifest** — routes, navigation tree and page content generated
  from `config/site.config.json`, validated in CI (`npm run validate:config`).
- **Component registry** — every distributable primitive, feature component
  and token file published as a universal `registry:item`, installable with
  `npx shadcn add https://.../r/<item>.json` without `components.json` or
  Tailwind.
- **Documentation site** — MDX-based docs (`docs/content`) served at
  `/`, with interactive component playgrounds, live code previews, and
  auto-generated props tables (`react-docgen` + a custom JSDoc parser) and
  design-token reference.
- **Internationalization** — labels and dictionaries kept out of components
  (`src/i18n`, `src/utils/i18n`), locale negotiation, and d3 number/date
  formatters resolved per locale instead of defaulting to `en-US`.
- **Testing & CI** — unit tests (Vitest) for pure functions and visual
  components, Playwright end-to-end smoke/visual/edge-case suites, and a
  `verify` GitHub Actions workflow (lint, tests, palette/config/GraphQL/i18n
  checks, registry and docs build) gating `main`.

### Changed

- **Next.js 16 / React 19.2 migration** — adopted the React Compiler
  (`reactCompiler: true`), removing manual `useMemo`/`useCallback` outside
  the few cases where a stable identity is functionally required.
- **Performance pass** across header, filters and charts: debounced inputs
  and drag handlers, memoized default filters, dynamic imports for 3D chart
  marks, SWR-based data fetching, and the root layout converted to a Server
  Component.
- **Color system** unified into a single primitives → semantic tokens →
  feature/component tokens cascade; legacy, duplicated color aliases removed.
- All internal imports migrated to `@/` path aliases.

### Fixed

- CSV export in the table component sanitized against formula/CSV injection.
- SSR/hydration issues in navigation (`useId` mismatches) and chart
  components (layout effects running on the server).
- Numerous accessibility fixes across navigation, tabs and table
  components (focus trap, `aria-*` attributes, semantic roles and tags,
  roving tabindex).

[Unreleased]: https://github.com/qbolliet/dashboard-template-frontend/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/qbolliet/dashboard-template-frontend/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/qbolliet/dashboard-template-frontend/releases/tag/v0.1.0
