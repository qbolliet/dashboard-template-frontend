import { test, expect } from '@playwright/test';
import type { Locator } from '@playwright/test';
import { playgroundFrame, previewFrame, clickTab, expectStyled } from './helpers/previewFrame';
import path from 'node:path';

// Masque le bandeau collant de la doc dans les captures — cf. le fichier CSS et
// e2e/docs/visual.spec.ts, qui l'utilise déjà pour les cadres de playground.
const STICKY_HEADER_CSS = path.join(__dirname, 'helpers', 'screenshot.css');

// =================================================================
// CAS LIMITES DES COMPOSANTS
// =================================================================
// Chaque bloc ci-dessous vérifie, sur la page de documentation du composant, un cas limite
// que ni le crawl de smoke.spec.ts ni les tests visuels ne couvrent.

test.describe('Chart — coercition ISO et branchement loading/error/success', () => {
  // chart-api.jsx (registry/examples), câblé dans docs/content/fr/features/chart.mdx :
  // useFactTable() alimente <Chart x="date_obs"> avec une colonne ISO brute,
  // convertie en interne par `coerce()`. Le crawl de e2e/smoke.spec.ts vérifie déjà
  // l'absence d'erreur console sur cette page ; ce test vérifie en plus que la branche
  // SUCCESS est bien celle qui s'affiche (pas de blocage sur "Chargement…").
  test('la branche succès rend le graphique', async ({ page }) => {
    await page.goto('/fr/features/chart');
    const frame = previewFrame(page, 'Données API');

    await expect(frame.getByText('Erreur de chargement', { exact: false })).toHaveCount(0);
    await expect(frame.locator('svg')).toBeVisible();
  });
});

// 10 pays × 12 mois, cf. makeHeatmapData.
const HEATMAP_CELL_COUNT = 120;

test.describe('Chart — heatmap, deux layouts de légende', () => {
  // Instantanés win32 uniquement — cf. `testIgnore` dans playwright.config.ts.
  test.skip(!!process.env.E2E_SKIP_VISUAL, 'régression visuelle désactivée sur cet OS');
  // chart-heatmap.jsx : la légende séquentielle (z) bascule entre une disposition
  // verticale repliée et une disposition horizontale pleine largeur selon l'espace
  // disponible.
  for (const [label, width] of [['etroit', 480], ['large', 1280]] as const) {
    test(label, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/fr/features/chart');
      const frame = previewFrame(page, 'Heatmap');
      // Les marques d'abord : le <svg> existe avant ses cellules, et un cliché pris entre les
      // deux montre une grille vide. 10 pays × 12 mois (registry/examples/chart-heatmap.jsx,
      // makeHeatmapData), chacune avec un remplissage non vide.
      const cells = frame.locator('.chart-marks-heatmap-cell');
      await expect(cells).toHaveCount(HEATMAP_CELL_COUNT);
      await expect
        .poll(() => cells.evaluateAll((nodes) => nodes.every((node) => (node.getAttribute('fill') || (node as SVGElement).style.fill) !== '')))
        .toBe(true);
      // Puis la légende séquentielle : sa feuille de style est appliquée (display: flex, que
      // seule `.chart-seq-legend` pose) et sa barre a une épaisseur, signe que la disposition
      // (verticale repliée ou horizontale pleine largeur) a été calculée.
      await expectStyled(frame, '.chart-seq-legend', 'display', 'flex');
      await expect
        .poll(() =>
          frame.locator('.chart-seq-bar, .chart-seq-bar-v').first().evaluate((bar) => bar.getBoundingClientRect().height),
        )
        .toBeGreaterThan(0);
      // Polices chargées (la largeur du texte pilote le positionnement), puis deux frames
      // d'animation pour que la mise en page visx/d3 retombe.
      await page.evaluate(
        () =>
          document.fonts.ready.then(
            () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
          ),
      );
      // Tolérance plus large que le défaut du projet (0,02) : ce SVG est dense en texte
      // (étiquettes de mois/pays, valeurs de légende) et sensible, sous charge CPU
      // partagée, à des écarts de rastérisation sous-pixel des polices — constaté en
      // pratique (jusqu'à ~15 % de pixels différents entre deux exécutions par ailleurs
      // visuellement identiques). Ce que ce test vérifie — PRÉSENCE de la disposition
      // repliée vs pleine largeur de la légende — reste couvert malgré cette tolérance.
      // `stylePath` : à 480 px, le cadre est photographié après un défilement qui le glisse
      // sous le bandeau collant, dont une hauteur variable entrait alors dans la capture.
      await expect(frame).toHaveScreenshot(`chart-heatmap-legend-${label}.png`, {
        maxDiffPixelRatio: 0.02,
        stylePath: STICKY_HEADER_CSS,
      });
    });
  }
});

test.describe('Table — lignes vides / branchement API', () => {
  // table-empty.jsx et table-api.jsx (registry/examples) portent les cas
  // loading/error/lignes-vides.
  test('data=[] affiche le message de remplacement', async ({ page }) => {
    await page.goto('/fr/features/table');
    const frame = previewFrame(page, 'Aucune ligne');
    await expect(frame.getByText('Aucune ligne ne correspond aux filtres.')).toBeVisible();
  });

  test('la branche succès rend des lignes', async ({ page }) => {
    await page.goto('/fr/features/table');
    const frame = previewFrame(page, 'Données API');

    await expect(frame.getByText('Erreur de chargement', { exact: false })).toHaveCount(0);
    await expect(frame.locator('tbody tr').first()).toBeVisible();
  });
});

// Les trois tests Globe ci-dessous partagent un même moteur WebGL coûteux (rendu
// logiciel en environnement headless, sans GPU) : les faire tourner EN PARALLÈLE avec
// d'autres instances Chromium concurrentes les affame de cycles CPU, au point de faire
// échouer des assertions par simple lenteur (constaté empiriquement — canvas introuvable
// dans les 5 s, rotation non détectée dans les 2 s). `serial` les isole les uns des
// autres ; ils continuent de tourner en parallèle du reste de la suite.
test.describe.serial('Globe', () => {
  test.describe('prefers-reduced-motion', () => {
    // GlobeEngine force autoRotate/arcsDynamic à false au montage quand la préférence
    // système est active (Globe.jsx, effet ~L220).
    //
    // PAS DE VÉRIFICATION PAR LE CONTENU DU CANVAS. Trois techniques sont sans issue sous le rendu
    // WebGL LOGICIEL (headless, sans GPU) de cet environnement :
    //   1. `canvas.toDataURL()` — renvoie la MÊME image qu'il y ait rotation ou non
    //      (buffer non préservé entre deux lectures, cf. `preserveDrawingBuffer`) ;
    //   2. `canvas.getContext('2d').drawImage(canvasWebGL, …)` puis `getImageData` —
    //      renvoie systématiquement un canvas UNIFORME (0,0,0,0), y compris sur un
    //      globe fraîchement monté, pour la même raison ;
    //   3. `locator.screenshot()` (capture compositée, CDP) — n'atteint jamais l'état
    //      « stable » que Playwright attend avant de déclencher, y compris avec
    //      reduced-motion actif : expire systématiquement.
    // Modifier le moteur pour exposer un état de rotation testable (ex. render à la
    // demande) serait disproportionné. Le contenu visuel du globe est donc exclu, et le test garde
    // ce qui reste observable de façon fiable : absence d'erreur console et présence du canvas, ci-dessous et dans
    // e2e/smoke.spec.ts (qui charge déjà /fr/features/globe sous reducedMotion: 'reduce',
    // le défaut du projet — cf. playwright.config.ts).
    test('se monte sans erreur sous reduced-motion', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });

      const consoleErrors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push(message.text());
      });

      await page.goto('/fr/features/globe');

      // .globe-stage canvas SEUL est ambigu : globe.mdx rend aussi deux <Globe> figés
      // en « Cas d'usage » (globe-toolbar-restricted, globe-points-only) — on cible
      // donc spécifiquement le canvas du PLAYGROUND.
      const canvas = playgroundFrame(page, 'Globe').locator('canvas');
      await expect(canvas).toBeVisible({ timeout: 15_000 });
      await page.waitForTimeout(600);

      expect(consoleErrors, 'aucune erreur console sous reduced-motion').toEqual([]);
    });
  });

  test.describe('épuisement des contextes WebGL', () => {
    // dispose() libère explicitement les ressources GPU ET force la perte du contexte
    // (renderer.forceContextLoss()) pour que Chrome ne sature pas son plafond (~16
    // contextes actifs) après quelques montages/démontages — cf. le commentaire de
    // GlobeEngine.dispose(). Navigation CLIENTE répétée (next/link, pas de rechargement
    // complet) : un rechargement complet libérerait tout de lui-même et ne testerait rien.
    test('des montages/démontages client-side répétés ne dégradent pas le rendu', async ({ page }) => {
      // Chronométré en pratique sur cette machine (rendu WebGL logiciel, sans GPU,
      // headless) : chaque aller-retour de navigation cliente vers/depuis la page du
      // globe prend jusqu'à ~18 s à lui seul (déchargement du moteur Three.js compris),
      // bien au-delà d'une transition next/link ordinaire. 5 cycles suffisent à
      // démontrer que dispose() ne laisse rien fuir d'un montage à l'autre sans faire
      // dériver le test vers un temps d'exécution déraisonnable — cf. le commentaire de
      // tête sur les 20 contextes, qui reste la limite théorique visée par le code, pas
      // le nombre de cycles que CE test doit reproduire.
      test.setTimeout(600_000);

      const webglErrors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' && /webgl|context/i.test(message.text())) {
          webglErrors.push(message.text());
        }
      });

      await page.goto('/fr/features/globe');
      const initialCanvas = playgroundFrame(page, 'Globe').locator('canvas');
      await expect(initialCanvas).toBeVisible({ timeout: 15_000 });
      // Amorce : l'initialisation du moteur (géométrie de ~82k sommets, décodage de
      // textures) occupe le thread principal assez longtemps — sous rendu logiciel
      // (headless, sans GPU) — pour retarder la prise en compte du tout premier clic
      // bien au-delà d'une course d'hydratation ordinaire. On laisse le moteur finir
      // avant de commencer le cycle, plutôt que de gonfler le budget de CHAQUE clic.
      await page.waitForTimeout(1_500);

      const previous = page.getByRole('link', { name: 'Précédent' });
      const next = page.getByRole('link', { name: 'Suivant' });

      // Chaque clic est vérifié par l'URL atteinte, pas supposé : un clic tiré avant la
      // fin de l'hydratation (même course que clickTab, cf. e2e/docs/helpers/previewFrame.ts)
      // laisserait le cycle dériver vers d'autres pages de la doc plutôt que de réellement
      // alterner header ⇄ globe, ce qui invaliderait le compte de montages/démontages.
      //
      // Le délai d'URL est LONG (25 s) : une navigation cliente depuis/vers le globe peut
      // prendre ~18 s sous rendu logiciel. Avec un délai court, la boucle recliquait
      // pendant que la navigation était en cours et l'annulait à chaque tentative, sans
      // jamais aboutir sous charge. Le reclic ne sert qu'au cas « clic sans effet avant
      // hydratation », où l'URL ne bouge pas du tout.
      const followAndExpect = async (link: Locator, path: string) => {
        await expect(async () => {
          await link.click();
          await expect(page).toHaveURL(new RegExp(`${path}$`), { timeout: 25_000 });
        }).toPass({ timeout: 90_000, intervals: [0] });
      };

      // Ordre de lecture : Globe (5) précède Header (6) dans la section Features — on part
      // donc vers le header par « Suivant » et on revient au globe par « Précédent ».
      for (let i = 0; i < 5; i += 1) {
        await followAndExpect(next, '/fr/features/header');
        await followAndExpect(previous, '/fr/features/globe');
      }

      // Sanity finale : le canvas est toujours là et visible après le cycle — pas de
      // vérification par le CONTENU du canvas, cf. le commentaire de tête du bloc
      // « prefers-reduced-motion » ci-dessus (techniques de lecture toutes sans issue
      // sous ce rendu WebGL logiciel).
      const canvas = playgroundFrame(page, 'Globe').locator('canvas');
      await expect(canvas).toBeVisible({ timeout: 15_000 });
      expect(webglErrors, 'aucune erreur de contexte WebGL après les cycles').toEqual([]);
    });
  });
});

test.describe('Tabs — cas limites (docs/content/fr/components/tabs.mdx)', () => {
  // Les cinq exemples ci-dessous (registry/examples/tabs-*.jsx) servent de fixtures
  // directes à ces tests.

  test('tabs-disabled — onglet désactivé non sélectionnable, sauté au clavier', async ({ page }) => {
    await page.goto('/fr/components/tabs');
    const frame = previewFrame(page, 'Onglet désactivé');
    const disabledTab = frame.getByRole('tab', { name: 'Invitations (indisponible)' });

    await expect(disabledTab).toHaveAttribute('aria-disabled', 'true');

    // Amorce : une VRAIE transition d'onglet (clic réessayé, cf. clickTab) prouve que
    // React a fini de raccrocher ses gestionnaires avant qu'on s'appuie sur un événement
    // clavier — non idempotent, celui-là, donc pas rejouable en cas d'échec silencieux.
    await clickTab(frame, 'Rôles');
    await clickTab(frame, 'Membres actifs');

    // aria-disabled (contrairement à l'attribut natif `disabled`) laisse le bouton
    // focusable : ce clic forcé DÉPLACE donc le focus sur l'onglet désactivé lui-même.
    await disabledTab.click({ force: true });
    await expect(disabledTab).toHaveAttribute('aria-selected', 'false');

    // Flèche droite depuis « Membres actifs » doit sauter l'onglet désactivé et
    // atteindre directement « Rôles » — d'où le refocus explicite : partir du focus
    // laissé par le clic ci-dessus (sur l'onglet désactivé, hors piste navigable)
    // ferait entrer par l'extrémité (TabList.jsx, activeIndex === -1) et masquerait
    // le comportement réellement testé ici.
    await frame.getByRole('tab', { name: 'Membres actifs' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(frame.getByRole('tab', { name: 'Rôles' })).toBeFocused();
  });

  test('tabs-keep-mounted — la saisie survit à un aller-retour d’onglet', async ({ page }) => {
    await page.goto('/fr/components/tabs');
    const frame = previewFrame(page, 'Persistance');
    const input = frame.getByPlaceholder('Saisissez du texte…');

    await input.fill('brouillon en cours');
    await clickTab(frame, 'Aperçu');
    await clickTab(frame, 'Brouillon');

    await expect(input).toHaveValue('brouillon en cours');
  });

  test('tabs-controlled — le parent pilote l’onglet actif', async ({ page }) => {
    await page.goto('/fr/components/tabs');
    const frame = previewFrame(page, 'Mode contrôlé');

    await expect(frame.getByText('Granularité active :')).toContainText('jour');
    await clickTab(frame, 'Semaine');
    await expect(frame.getByText('Granularité active :')).toContainText('semaine');
    await expect(frame.getByRole('tab', { name: 'Semaine' })).toHaveAttribute('aria-selected', 'true');
  });

  test('tabs-no-default — repli du roving tabindex sans sélection', async ({ page }) => {
    await page.goto('/fr/components/tabs');
    const frame = previewFrame(page, 'repli du roving tabindex');
    const tabs = frame.getByRole('tab');

    await expect(tabs).toHaveCount(3);
    for (const tab of await tabs.all()) {
      await expect(tab).toHaveAttribute('aria-selected', 'false');
    }
    // Exactement un onglet reste atteignable au clavier (tabindex=0) — le repli — les
    // deux autres sont à -1.
    await expect(frame.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);
    await expect(frame.locator('[role="tab"][tabindex="-1"]')).toHaveCount(2);
  });

  test('tabs-overflow — la piste déborde et défile horizontalement', async ({ page }) => {
    await page.goto('/fr/components/tabs');
    const frame = previewFrame(page, 'défilement horizontal');
    const track = frame.getByRole('tablist');

    const [scrollWidth, clientWidth] = await track.evaluate((el) => [el.scrollWidth, el.clientWidth]);
    expect(scrollWidth, 'la piste doit déborder de sa largeur visible').toBeGreaterThan(clientWidth);
  });
});
