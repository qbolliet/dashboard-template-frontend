/**
 * Statut d'une liste de modèles
 *
 * Une table de correspondance traduit le statut métier en variante et en libellé : les
 * données gardent leur vocabulaire, le badge le sien.
 *
 * @item badge
 */

// Importation des modules
import Badge from '@/components/ui/Badge/Badge';

const STATUS = {
  live: { variant: 'success', label: 'En production' },
  training: { variant: 'warning', label: 'Entraînement' },
  archived: { variant: 'neutral', label: 'Archivé' },
};

const MODELS = [
  { name: 'Prévision du PIB', status: 'live' },
  { name: "Nowcasting de l'inflation", status: 'training' },
  { name: 'Modèle de chômage 2022', status: 'archived' },
];

const BadgeStatusList = () => (
  <ul style={{ display: 'grid', gap: 'var(--spacing-sm)', margin: 0, padding: 0, listStyle: 'none' }}>
    {MODELS.map(({ name, status }) => (
      <li key={name} style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--spacing-lg)' }}>
        <span>{name}</span>
        <Badge variant={STATUS[status].variant}>{STATUS[status].label}</Badge>
      </li>
    ))}
  </ul>
);

export default BadgeStatusList;
