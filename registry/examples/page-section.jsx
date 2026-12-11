'use client';

/**
 * Page d'accueil de section
 *
 * L'entrée d'une rubrique : un globe situe les pages de la section, puis une carte de lien
 * mène à chacune. Les deux vues lisent la même liste `SECTION.pages` : une page ajoutée à la
 * liste reçoit à la fois son point sur le globe et sa carte. Le globe est décoratif (aucune
 * barre d'outils) et `ariaLabel` le nomme pour les technologies d'assistance.
 *
 * @of pages
 * @item pages
 * @item globe
 * @item link-card
 * @item card-grid
 * @asset /images/cards/data-visualization.svg
 * @asset /images/cards/network-nodes.svg
 * @asset /images/cards/geometric-pattern.svg
 */

// Importation des modules
import CardGrid from '@/components/ui/CardGrid/CardGrid';
import LinkCard from '@/components/ui/LinkCard/LinkCard';
import { Globe } from '@/features/globe';
import PageBody from '@/page-templates/components/PageBody/PageBody';
import PageHeader from '@/page-templates/components/PageHeader/PageHeader';

// La section et ses pages, dans la forme d'un nœud du manifeste (nom, description,
// enfants), complétée des coordonnées que le globe affiche.
const SECTION = {
  name: 'Comptabilité nationale',
  description: 'Les grands agrégats de la comptabilité nationale, pays par pays.',
  pages: [
    {
      id: 'france',
      name: 'France',
      description: 'PIB et consommation des ménages, en séries trimestrielles.',
      link: '#france',
      image: '/images/cards/data-visualization.svg',
      lat: 48.85,
      lon: 2.35,
    },
    {
      id: 'allemagne',
      name: 'Allemagne',
      description: 'Les mêmes séries pour le premier partenaire commercial de la France.',
      link: '#allemagne',
      image: '/images/cards/network-nodes.svg',
      lat: 52.52,
      lon: 13.4,
    },
    {
      id: 'zone-euro',
      name: 'Zone euro',
      description: "Les agrégats de l'ensemble des pays membres, pour situer chaque économie.",
      link: '#zone-euro',
      image: '/images/cards/geometric-pattern.svg',
      lat: 50.11,
      lon: 8.68,
    },
  ],
};

// Points du globe : `label` titre la tooltip, `sub` en est le sous-titre.
const POINTS = SECTION.pages.map(({ id, name, description, lat, lon }) => ({
  id,
  label: name,
  sub: description,
  lat,
  lon,
}));

// Flux : chaque pays relié à l'agrégat de la zone, par l'`id` des points.
const ARCS = [
  { from: 'france', to: 'zone-euro' },
  { from: 'allemagne', to: 'zone-euro' },
];

const PageSection = ({ locale, dictionary } = {}) => (
  <PageBody>
    <PageHeader name={SECTION.name} description={SECTION.description} />

    <Globe
      points={POINTS}
      arcs={{ data: ARCS, mark: 'glow' }}
      toolbar={[]}
      defaults={{ arcsDynamic: true }}
      ariaLabel={`Pages de la section ${SECTION.name}, situées sur le globe`}
      height={360}
      locale={locale}
      uiLabels={dictionary?.globe}
    />

    {/* Une navigation nommée : un lecteur d'écran la liste parmi les régions de la page. */}
    <nav aria-label={`Pages de la section ${SECTION.name}`}>
      {/* Trois cartes par ligne, comme la grille d'IndicatorGroupPage ; une colonne sur mobile. */}
      <CardGrid perRow={3}>
        {SECTION.pages.map((page) => (
          <LinkCard
            key={page.id}
            image={page.image}
            title={page.name}
            description={page.description}
            link={page.link}
          />
        ))}
      </CardGrid>
    </nav>
  </PageBody>
);

export default PageSection;
