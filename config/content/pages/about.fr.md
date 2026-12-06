## Le projet

Ce site est la démonstration du template **dashboard-template-frontend** : des
tableaux de bord sur les comptes nationaux et les finances publiques françaises,
générés à partir d'un manifeste plutôt qu'écrits page par page. Les données affichées
sont des données de démonstration.

## Comment les pages sont faites

Chaque entrée de la navigation est un nœud de `config/site.config.json`, qui déclare
son chemin, son libellé et son type de page :

| Type | Ce que la page affiche |
|---|---|
| `home` | l'accueil : un bandeau et des cartes de liens |
| `indicator` | un indicateur : chiffres clés, filtres et graphique |
| `indicator_group` | un regroupement, qui liste ses sous-pages |
| `content` | du texte rédigé, comme cette page |

Ajouter une page, c'est ajouter un nœud : aucun composant à écrire.

## Sources des données

Les données proviennent de l'API GraphQL désignée par `NEXT_PUBLIC_API_URL`. En son
absence, le site sert des jeux de démonstration locaux — c'est le cas ici. Pour un
exemple, voyez la page du [PIB](/comptabilite-nationale/france/pib).

## Rédiger une page comme celle-ci

Cette page est un fichier Markdown, `config/content/pages/about.fr.md`, désigné par le
champ `source` de son nœud ; sa version anglaise est un fichier voisin. Un lien
interne s'écrit comme un chemin du manifeste, sans langue : la langue de la page lui
est ajoutée au rendu.
