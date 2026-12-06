import { defineConfig, devices } from '@playwright/test';
import { docsRoutes } from './e2e/docs/helpers/routes';
import { siteRoutes } from './e2e/helpers/routes';

// =================================================================
// PLAYWRIGHT — fumée, parcours et régression visuelle
// =================================================================
// Un seul navigateur (Chromium) : la régression visuelle compare des captures
// d'écran, et faire varier le moteur de rendu entre exécutions ajouterait une
// source de diff sans rapport avec le composant testé. Voir la section
// « Testing » de README.md pour la procédure de régénération des instantanés.
//
// DEUX PROJETS, DEUX SERVEURS. La documentation et le site sont deux surfaces servies
// l'une OU l'autre par Next (cf. SURFACES dans next.config.ts) : chaque projet a son
// dossier de specs, son port et son `webServer`. Les ports (3100, 3101) diffèrent de ceux
// des serveurs de développement (3000, 3001), et `PLAYWRIGHT=1` leur donne leur propre
// `distDir` : la suite tourne à côté d'un `npm run dev` ouvert, sans conflit de verrou.
//
// Les commandes appellent `next dev` directement, avec `SURFACE` explicite, plutôt que
// les scripts de package.json, dont le sens dépend du dépôt : `npm run dev` sert la
// documentation dans le dépôt template, le site après `npm run eject --keep-docs`.

const DOCS_PORT = 3100;
const SITE_PORT = 3101;
const DOCS_URL = `http://localhost:${DOCS_PORT}`;
const SITE_URL = `http://localhost:${SITE_PORT}`;

export default defineConfig({
  // Les instantanés ne sont versionnés que pour `win32` (suffixe -<projet>-win32) : sous
  // Linux ils n'existent pas, et les générer sur un autre OS que celui de la CI donnerait
  // des diffs de rastérisation de police. E2E_SKIP_VISUAL=1 (posé par le job `e2e` de
  // verify.yml) écarte donc la régression visuelle ; elle reste jouée en local.
  testIgnore: process.env.E2E_SKIP_VISUAL ? ['**/visual.spec.ts'] : [],
  // Réchauffe les routes de chaque projet (`metadata.warmup`) séquentiellement avant le
  // run parallèle — cf. le commentaire de tête de e2e/global-setup.ts (course de
  // compilation de `next dev`).
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Une reprise PARTOUT, y compris en local, et non plus en CI seulement.
  //
  // Raison : deux familles de tests sont sensibles à la famine CPU décrite sous `workers`
  // — les captures de régression visuelle (une transition CSS pas tout à fait terminée
  // donne ~3 % de pixels différents) et les tests WebGL du globe. Chacune passe
  // systématiquement lancée seule ; dans la suite complète, une exécution sur deux voit
  // UNE cible échouer, jamais la même. La suite ayant grossi avec l'internationalisation
  // (le test de fumée couvre désormais chaque route dans chaque langue), le phénomène est
  // devenu régulier.
  //
  // ÉTAT MESURÉ (17/10/2026, win32, 2 workers) : après stabilisation des tests — capture du
  // bandeau collant masquée, attente du CSS paresseux de `Table`, navigation du globe non
  // annulée par ses propres reclics, pastille de dev Next masquée — deux exécutions complètes
  // consécutives avec `--retries=0` donnent 250/250, soit 0 reprise nécessaire. La reprise
  // reste donc un filet d'ENVIRONNEMENT, pas une dépendance : une reprise observée dans un
  // rapport (« flaky ») est un test à corriger, pas à tolérer.
  //
  // Playwright distingue « flaky » de « passed » dans son rapport : une vraie régression
  // échoue à la reprise et reste donc visible. Ce réglage ne masque rien, il absorbe une
  // instabilité d'ENVIRONNEMENT.
  retries: process.env.CI ? 2 : 1,
  // Plafonné à 2 (jamais `undefined`/tous les cœurs) : le globe (WebGL) rend en LOGICIEL
  // dans ce genre d'environnement (headless, sans GPU) et est mesurablement lent — constaté
  // en pratique, une exécution à 4 workers fait timeouter des routes normalement rapides
  // (/features/filter, /features/globe) par simple famine CPU pendant que les tests du
  // globe tournent. e2e/docs/edge-cases.spec.ts isole déjà SES propres tests Globe entre eux
  // (`test.describe.serial`) ; ce plafond global les isole aussi des AUTRES fichiers.
  // 1 en CI (runners à 2 cœurs partagés, mêmes raisons) ; 2 en local.
  workers: process.env.CI ? 1 : 2,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'html',
  // Généreux (défaut Playwright : 30 s) pour la même raison que `workers` ci-dessus.
  timeout: 60_000,

  use: {
    trace: 'on-first-retry',
    // Neutralise une source d'instabilité citée par la consigne : les animations
    // pilotées par CSS (@media (prefers-reduced-motion: reduce), 22 fichiers du
    // dépôt) ET la rotation/comète WebGL du globe, qui lit la même préférence au
    // montage (cf. src/features/globe/components/Globe/Globe.jsx). Les captures
    // d'écran désactivent en plus, par défaut Playwright, les transitions/
    // animations CSS restantes le temps du cliché.
    //
    // Sous `contextOptions` et non directement sous `use` : cette version de
    // @playwright/test (1.62) ne remonte pas encore `reducedMotion` dans son type
    // `PlaywrightTestOptions` aplati (contrairement à `colorScheme`/`viewport`),
    // seul `contextOptions: BrowserContextOptions` l'accepte — vérifié dans
    // node_modules/playwright/types/test.d.ts, qui documente d'ailleurs cette
    // forme comme l'exemple canonique.
    contextOptions: {
      reducedMotion: 'reduce',
    },
  },

  expect: {
    // Tolérance globale : anti-aliasing/rendu sous-pixel, pas motif de faux positif.
    // Le globe (WebGL) est exclu de la comparaison pixel — cf. e2e/docs/edge-cases.spec.ts.
    //
    // `caret: 'initial'` : par défaut Playwright pose `caret-color: transparent` sur le DOM
    // le temps du cliché, ce que React voit comme un écart d'hydratation (style inline
    // inattendu sur les <input>) si la capture tombe pendant l'hydratation — d'où un
    // avertissement en développement, sans rapport avec l'application.
    toHaveScreenshot: { maxDiffPixelRatio: 0.02, caret: 'initial' },
  },

  projects: [
    {
      name: 'docs',
      testDir: './e2e/docs',
      use: { ...devices['Desktop Chrome'], baseURL: DOCS_URL },
      metadata: { warmup: docsRoutes() },
    },
    {
      name: 'site',
      testDir: './e2e/site',
      use: { ...devices['Desktop Chrome'], baseURL: SITE_URL },
      metadata: { warmup: siteRoutes() },
    },
  ],

  // Chaque commande fait tourner les générateurs dont SA surface a besoin avant `next dev`
  // — donc les artefacts générés sont déjà résolus quand le serveur répond : tout le
  // pipeline pour la documentation (`generate`), l'index de recherche seul pour le site.
  // `reuseExistingServer` en local évite de relancer un serveur déjà démarré à la main sur
  // le même port pendant le développement des tests ; en CI, toujours un serveur frais.
  webServer: [
    {
      command: `npm run generate && npx next dev --port ${DOCS_PORT}`,
      url: DOCS_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: { SURFACE: 'docs', PLAYWRIGHT: '1' },
    },
    {
      command: `npm run build:search && npx next dev --port ${SITE_PORT}`,
      url: SITE_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: { SURFACE: 'site', PLAYWRIGHT: '1' },
    },
  ],
});
