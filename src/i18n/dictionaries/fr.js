// =================================================================
// DICTIONNAIRE FRANÇAIS — langue de référence du template
// =================================================================
// Ce fichier est la référence : `npm run check:i18n` compare tous les autres
// dictionnaires à celui-ci et signale, par langue, les clés manquantes et les clés en
// trop. Une clé ajoutée ici sans traduction ailleurs n'est donc jamais silencieuse.
//
// STRUCTURE — un espace de noms par unité distribuable, et les clés d'un espace de noms
// sont exactement celles de la constante `DEFAULT_LABELS` du composant correspondant.
// Cette correspondance n'est pas une convention de confort : c'est ce qui permet à un
// layout d'écrire `<Header labels={dict.header} />` sans adaptateur, et à check-i18n de
// vérifier les deux côtés l'un contre l'autre.
//
// TROIS FORMES DE VALEUR, et une seule raison de choisir l'une plutôt qu'une autre :
//
//   'Rechercher'                                  chaîne — le cas ordinaire
//   'Trier par {column}'                          gabarit — voir utils/i18n/interpolate.js
//   { one: '{count} ligne', other: '{count} lignes' }
//                                                 accord en nombre — voir utils/i18n/pluralize.js
//
// CE QU'ON N'ÉCRIT PAS ICI :
//   • des FONCTIONS. Le dictionnaire est chargé par un Server Component puis passé en
//     prop à des composants clients ; une fonction ne franchit pas cette frontière.
//     D'où les gabarits.
//   • des NOMBRES ou des DATES mis en forme. Ils dépendent de la locale mais pas de la
//     traduction : ils vivent dans src/utils/locale/formats.js.
//   • du CONTENU. Les titres de pages, la prose d'accueil et les libellés d'opérateurs
//     sont dans config/ — voir le guide d'internationalisation de la documentation en ligne du template.
//
// TYPOGRAPHIE — les conventions françaises (espace fine avant « : », guillemets « »)
// s'écrivent DANS les libellés d'ici, jamais dans le JSX. C'est ce qui permet à la
// traduction anglaise d'utiliser les siennes sans toucher au composant.

const fr = {
    // -------------------------------------------------------------
    // Header et navigation
    // -------------------------------------------------------------
    header: {
        skipToContent: 'Passer la navigation',
        logoAlt: 'Logo du site',
        toggleSidebar: 'Basculer la navigation latérale',
        // Repli du fil d'Ariane quand aucun nœud ne correspond au chemin courant.
        pageFallback: 'Page',
    },

    searchBar: {
        form: "Rechercher dans l'application",
        // {shortcut} est résolu selon la plateforme (Ctrl sur Windows/Linux, ⌘ sur
        // macOS).
        placeholder: 'Rechercher... ({shortcut})',
        clear: 'Effacer la recherche',
        suggestions: 'Suggestions de recherche',
        noResults: 'Aucun résultat',
    },

    sidebar: {
        panel: 'Navigation latérale',
        menu: 'Navigation latérale principale',
        logoAlt: 'Logo du site',
        resize: 'Redimensionner la barre latérale',
        opened: 'Navigation latérale ouverte',
        closed: 'Navigation latérale fermée',
        expandGroup: 'Ouvrir le groupe',
        collapseGroup: 'Fermer le groupe',
        expandIcon: 'Ouvrir',
        collapseIcon: 'Fermer',
    },

    sidebarSwitcher: {
        // Espace fine insécable avant le deux-points : convention française, absente en
        // anglais — d'où sa place dans le libellé et non dans le JSX.
        trigger: 'Sélecteur de navigation : {selection}',
        placeholder: 'Sélectionner',
        emptySelection: 'Aucune sélection',
        selected: '{name} sélectionné',
        logoAlt: 'Logo',
    },

    topbar: {
        nav: 'Menu de navigation',
        resize: 'Redimensionner le menu',
        openSubmenu: 'Ouvrir le sous-menu de {name}',
        closeSubmenu: 'Fermer le sous-menu de {name}',
        expandGroup: 'Développer le groupe {name}',
        collapseGroup: 'Réduire le groupe {name}',
        openDropdown: 'Ouvrir le menu déroulant',
        closeDropdown: 'Fermer le menu déroulant',
        expandMenu: 'Développer le menu',
        collapseMenu: 'Réduire le menu',
    },

    navTrigger: {
        label: 'Menu de navigation',
        open: 'Ouvrir le menu',
        close: 'Fermer le menu',
    },

    // -------------------------------------------------------------
    // Thème et pied de page
    // -------------------------------------------------------------
    theme: {
        // L'aria-label et le texte masqué visuellement parlent la même langue : sinon un lecteur
        // d'écran lirait les deux langues à la suite.
        light: 'clair',
        dark: 'sombre',
        toggle: 'Basculer entre thème clair et sombre',
        switchTo: 'Passer au thème {next}',
        current: 'Changer de thème. Thème actuel : {current}. Activer le thème {next}.',
    },

    footer: {
        logoAlt: 'Logo du site',
    },

    localeSwitcher: {
        label: 'Langue',
        // Nom accessible du déclencheur : le bouton n'affiche qu'un drapeau et un code
        // pays, donc rien qui nomme la fonction du contrôle. Le trou {language} y ajoute
        // la langue courante, seule façon pour un lecteur d'écran d'apprendre l'état
        // sans ouvrir le menu.
        button: 'Changer de langue — {language}',
        list: 'Langues disponibles',
        // Noms des langues dans LEUR PROPRE langue : un lecteur qui cherche l'anglais
        // cherche « English », pas « Anglais ». Convention universelle des sélecteurs.
        names: { fr: 'Français', en: 'English' },
    },

    // -------------------------------------------------------------
    // Gabarits de pages
    // -------------------------------------------------------------
    pages: {
        loading: 'Chargement des données…',
        error: 'Données indisponibles : {message}',
        subPagesOf: 'Sous-pages de {name}',
        observations: 'Observations',
        observationsNote: 'Lignes renvoyées par la requête',
        observationsFilteredNote: 'Après filtre, sur {total} au total',
        period: 'Période couverte',
        amplitude: 'Amplitude observée',
        rangeSeparator: ' → ',
        // Sélecteur des mesures du graphique (plusieurs : une série par mesure)
        measures: 'Mesures du graphique',
        measuresPlaceholder: 'Choisir une ou plusieurs mesures',
        chartTruncated: 'Graphique limité aux {count} premiers groupes : affinez le filtre pour tout afficher.',
    },

    notFound: {
        title: 'Page introuvable',
        description: "La page demandée n'existe pas ou a été déplacée.",
        backHome: "Retour à l'accueil",
    },

    // -------------------------------------------------------------
    // Tableau
    // -------------------------------------------------------------
    table: {
        actions: 'Actions du tableau',
        resetCaption: 'RESET',
        reset: 'Réinitialiser',
        resetTitle: 'Réinitialiser filtres, tri et colonnes supprimées',
        exportCsv: 'Exporter en .csv (filtres + tri appliqués)',
        exportParquet: 'Exporter en .parquet (filtres + tri appliqués)',
        copyFetch: 'Copier la requête fetch (JavaScript)',
        copyPython: 'Copier la requête Python (requests)',
        copyCurl: 'Copier la commande cURL',
        copyExport: 'Copier la commande d’export complet (.parquet, cURL)',
        exportStarted: 'Export en cours…',
        exportDone: 'Export terminé : {filename}',
        exportTooLarge: 'Le jeu de données est trop volumineux pour être exporté en entier : filtrez-le pour réduire le nombre de lignes.',
        exportRateLimited: 'Trop d’exports simultanés : réessayez dans {seconds} s.',
        exportRateLimitedNoDelay: 'Trop d’exports simultanés : réessayez dans un instant.',
        exportRejected: 'Export refusé : {detail}',
        exportFailed: 'L’export a échoué (erreur {status}).',
        exportNetworkError: 'L’export a échoué : l’API est injoignable.',
        filtersLabel: 'Filtres',
        removeFilter: 'Retirer le filtre {label}',
        removeSort: 'Retirer le tri',
        hiddenColumn: 'colonne masquée',
        restore: 'Restaurer',
        restoreColumn: 'Restaurer la colonne {label}',
        filterValues: 'Filtrer les valeurs…',
        clearSearch: 'Effacer la recherche',
        selectAll: 'Tout',
        selectNone: 'Aucun',
        noValue: 'Aucune valeur',
        emptyRows: 'Aucune ligne ne correspond aux filtres.',
        loadError: 'Erreur de chargement',
        sortBy: 'Trier par {label}',
        sortAsc: '{label} — croissant · cliquer pour décroissant',
        sortDesc: '{label} — décroissant · cliquer pour désactiver',
        clearAll: 'Tout effacer',
        // Guillemets français : l'anglais utilise les siennes dans sa traduction.
        removeColumn: 'Supprimer la colonne « {label} »',
        removeColumnAria: 'Supprimer la colonne {label}',
        filterColumn: 'Filtrer {label}',
        filterByValues: 'Filtrer par valeurs',
        copied: '{lang} · copié',
        rowCount: { one: '{count} ligne', other: '{count} lignes' },
        rowCountFiltered: { one: '{shown} / {count} ligne', other: '{shown} / {count} lignes' },
        columnCount: { one: '{count} colonne', other: '{count} colonnes' },
        valueCount: { one: '{count} valeur', other: '{count} valeurs' },
    },

    // -------------------------------------------------------------
    // Filtres — feature et primitives
    // -------------------------------------------------------------
    filter: {
        variable: 'Variable',
        variableHint: 'Variable — champ à filtrer',
        variablePlaceholder: 'Sélectionner une variable…',
        operation: 'Opération',
        operationHint: 'Opération — comparateur appliqué',
        operationPlaceholder: 'Opération…',
        value: 'Valeur',
        valueHint: 'Valeur — valeur(s) comparée(s)',
        valuesPlaceholder: 'Sélectionner des valeurs…',
        valuePlaceholder: 'Sélectionner une valeur…',
        addCriterion: 'Ajouter un critère',
        removeCriterion: 'Supprimer le critère',
        openBracket: 'Crochet ouvrant',
        closeBracket: 'Crochet fermant',
        // Connecteurs logiques, traduisibles comme le reste.
        and: 'ET',
        or: 'OU',
        connector: 'Connecteur logique',
        valid: 'Valide',
        invalid: 'Non valide',
        chooseVariableFirst: "Choisir d'abord une variable",
        maxCriteriaReached: 'Nombre maximum de critères atteint ({max}).',
    },

    selectMenu: {
        placeholder: 'Sélectionner…',
        selectAll: 'Tout sélectionner',
        remove: 'Retirer {value}',
        filterField: 'Filtrer {field}',
        filterOptions: 'Filtrer les options',
        openList: 'Ouvrir la liste',
        closeList: 'Fermer la liste',
        noResults: 'Aucun résultat',
        loading: 'Chargement…',
        loadError: 'Impossible de charger les options.',
        outOfScope: 'Hors périmètre',
    },

    typeAwareInput: {
        textPlaceholder: 'Texte libre…',
        // {mask} vient de src/utils/locale/formats.js : la forme de la date n'est pas une
        // traduction, c'est une convention de locale.
        datePlaceholder: '{mask}',
        rangePending: ' → …',
        integerRequired: 'Entier requis',
        decimalRequired: 'Nombre décimal requis',
        dateFormat: 'Format {mask}',
        valid: 'Valide',
        validRange: 'Plage valide',
        validDate: 'Date valide',
        openCalendar: 'Ouvrir le calendrier',
        calendar: 'Calendrier',
    },

    constraintField: {
        rangeLabel: 'Plage',
        minLabel: 'Min',
        maxLabel: 'Max',
        dateLabel: 'Date',
        valueLabel: 'Valeur',
        boundsLegend: 'Bornes',
        valueLegend: 'Valeur',
        minValue: 'Valeur minimale',
        maxValue: 'Valeur maximale',
        startAfterEnd: 'Début après la fin',
        mustBeBelowMax: 'Doit être ≤ max',
        mustBeAboveMin: 'Doit être ≥ min',
        outOfBounds: 'Hors de {range}',
    },

    calendar: {
        previousMonth: 'Mois précédent',
        nextMonth: 'Mois suivant',
        month: 'Mois',
        year: 'Année',
    },

    // -------------------------------------------------------------
    // Graphique
    // -------------------------------------------------------------
    chart: {
        toolbar: 'Outils du graphique',
        title: 'Graphique',
        value: 'Valeur',
        projection: 'Projection',
        cursor: 'Curseur',
        voronoiHover: 'Hover proximité (Voronoï)',
        pointTooltip: 'Tooltip sur points',
        resetZoom: 'Réinitialiser le zoom',
        exportSvg: 'Exporter en SVG',
        exportPng: 'Exporter en PNG',
        expand: 'Agrandir (pleine largeur)',
        collapse: 'Replier',
        noPositiveZ: 'Aucune valeur positive de z à représenter',
        expandMinimap: 'Déplier la mini-vue',
        collapseMinimap: 'Replier la mini-vue',
        showMinimaps: 'Afficher les mini-vues',
        wheelZoom: 'Zoom à la molette',
        before: 'Avant',
        after: 'Après',
        beforeAfterBar: 'Barre avant / après',
        interval: 'Intervalle',
        confidenceIntervals: 'Intervalles de confiance',
        normalizeBar: 'Barre de normalisation (100)',
        // Axes et séries tracés depuis les agrégats de l'API (useAggregatedChart)
        aggregateAxis: '{label} ({aggregation})',
        measureSeries: 'Mesure',
        aggregations: {
            SUM: 'somme',
            AVG: 'moyenne',
            MEDIAN: 'médiane',
            MIN: 'minimum',
            MAX: 'maximum',
            COUNT: 'effectif',
            MODE: 'mode',
        },
    },

    statCard: {
        // Espace fine insécable avant le deux-points, comme partout en français.
        summary: '{title} : {value}',
    },

    // -------------------------------------------------------------
    // Globe
    // -------------------------------------------------------------
    globe: {
        label: 'Globe terrestre interactif',
        toolbar: 'Outils du globe',
        toFlatMap: 'Passer en planisphère',
        toGlobe: 'Passer en globe',
        pointsShown: 'Points affichés',
        pointsHidden: 'Points masqués',
        flowsShown: 'Flux affichés',
        flowsHidden: 'Flux masqués',
        flowsAnimated: 'Flux dynamiques',
        flowsFrozen: 'Flux figés',
        showFlowsToAnimate: 'Affichez les flux pour les animer',
        noFlowToAnimate: 'Aucun flux à animer',
        rotationOn: 'Rotation activée',
        rotationOff: 'Rotation figée',
        wheelZoomOn: 'Zoom molette activé',
        wheelZoomOff: 'Zoom molette désactivé',
        showLayersForTooltips: 'Affichez les points ou les flux pour activer les tooltips',
        noDataToHover: 'Aucune donnée à survoler',
        tooltipsOn: 'Tooltips activées',
        tooltipsOff: 'Tooltips désactivées',
        expand: 'Agrandir (pleine largeur)',
        collapse: 'Replier',
        noLegendToMove: 'Déjà en pleine largeur : aucune légende',
        legend: 'Légende du globe',
        resetZoom: 'Réinitialiser le zoom',
    },

    // <docs>
    // -------------------------------------------------------------
    // Documentation du template (surface `npm run dev:docs`)
    // -------------------------------------------------------------
    // Chrome de la doc seulement : sidebar, fil d'Ariane, sommaire, pagination, bandeau de
    // repli, surfaces de démonstration. Le layout src/app/(docs)/[locale]/ le transmet en
    // props et par DocsLocaleProvider ; aucun composant de src/features/docs/ n'importe ce
    // fichier. Les marqueurs `<docs>` encadrent le bloc que `npm run eject` retire avec la
    // documentation : ne pas les supprimer.
    docs: {
        skipLink: 'Passer au contenu',
        badge: 'docs',
        sidebar: {
            label: 'Sections de la documentation',
        },
        breadcrumb: {
            label: "Fil d'Ariane",
            root: 'Documentation',
        },
        toc: {
            label: 'Sommaire de la page',
            title: 'Sur cette page',
        },
        pagination: {
            label: 'Pages précédente et suivante',
            previous: 'Précédent',
            next: 'Suivant',
        },
        // Bandeau d'une page servie dans la langue de référence faute de traduction. Jamais
        // affiché en français, langue de référence : la clé existe pour la parité.
        fallback: {
            title: 'Pas encore traduit',
            body: "Cette page n'est pas encore traduite dans cette langue : elle s'affiche dans sa version d'origine.",
        },
        // Ligne d'installation des pages de composant (`npx shadcn@latest add …`).
        install: {
            copy: "Copier la commande d'installation",
        },
        copy: {
            label: 'Copier le code',
            done: 'Code copié',
            text: 'Copier',
            doneText: 'Copié',
            component: 'Copier le code de {component}',
            example: "Copier le code de l'exemple {name}",
        },
        preview: {
            tabs: 'Aperçu et code — {title}',
            preview: 'Aperçu',
            code: 'Code',
            frame: 'Aperçu — {title}',
            loading: "Chargement de l'aperçu…",
        },
        // Aperçu d'une page complète (section Pages) : {title} reçoit le titre de l'exemple.
        pagePreview: {
            frame: 'Aperçu de la page — {title}',
            code: 'Code de la page',
            install: "Installer l'exemple",
        },
        // Cadre d'aperçu : {theme} et {next} reçoivent le nom du thème, `light` ou `dark`
        // de data-theme traduit par les deux clés du même nom.
        frame: {
            label: 'Aperçu du composant',
            theme: "Thème de l'aperçu : {theme}. Basculer en {next}.",
            themeTitle: 'Afficher cet aperçu en thème {next}',
            light: 'clair',
            dark: 'sombre',
        },
        playground: {
            label: 'Playground — {component}',
            render: 'Rendu — {component}',
            generated: 'code généré',
            controls: 'Contrôles du composant',
            loading: 'Chargement du playground…',
            none: 'aucun',
            empty: '(vide)',
            // Nom accessible du curseur qui double un champ numérique borné.
            slider: '{label} (curseur)',
        },
        tokenPlayground: {
            frame: 'Surcharge de tokens — {title}',
            defaultCaption: 'Par défaut',
            defaultLabel: 'Rendu par défaut',
            overrideCaption: 'Avec la surcharge',
            overrideLabel: 'Rendu avec les tokens surchargés',
            loading: 'Chargement…',
            snippet: 'à coller dans votre feuille de styles — .{scope}',
            copy: 'Copier la surcharge de tokens',
            dark: '{label} (sombre)',
        },
        propsTable: {
            prop: 'Prop',
            type: 'Type',
            default: 'Défaut',
            description: 'Description',
            required: 'requis',
            undocumented: 'Non documentée.',
            noProps: '{component} ne prend aucune prop.',
            noNamedProps: "{component} ne prend aucune prop nommée : il relaie tout ce qu'il reçoit à son élément racine.",
            restProps: 'Toute autre prop est transmise telle quelle à l’élément racine.',
        },
        // Galerie de la page « Icônes » : {name} est le nom d'export de l'icône.
        iconGallery: {
            label: "Galerie d'icônes",
            color: 'Couleur du parent',
            tones: {
                text: 'Texte',
                primary: 'Primaire',
                success: 'Succès',
                warning: 'Alerte',
                error: 'Erreur',
            },
            copy: "Copier l'import de {name}",
            copied: 'Import de {name} copié',
        },
        missing: {
            title: '{kind} introuvable :',
            available: 'Noms disponibles :',
            playground: 'Playground',
            example: 'Exemple',
            props: 'Table de props',
            playgroundHint: 'Les playgrounds sont déclarés dans docs/playgrounds/ et recensés dans docs/playgrounds/index.js.',
            exampleHint: 'Les exemples sont les fichiers de registry/examples/, indexés au build par scripts/build-registry.js.',
            propsHint: "Les tables de props sont dérivées des docstrings des composants du registry, au build, par scripts/build-props-doc.js. Le nom attendu est celui du composant (`Chart`), pas celui de l'item (`chart`).",
        },
    },
    // </docs>
};

export default fr;
