/**
 * Variantes de statut
 *
 * Les trois valeurs de `variant` côte à côte. Chaque libellé nomme l'état, que la
 * couleur ne fait que renforcer.
 *
 * @item badge
 */

// Importation des modules
import Badge from '@/components/ui/Badge/Badge';

const BadgeBasic = () => (
  <p style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-md)' }}>
    <Badge variant="success">Publié</Badge>
    <Badge variant="warning">En révision</Badge>
    <Badge>Brouillon</Badge>
  </p>
);

export default BadgeBasic;
