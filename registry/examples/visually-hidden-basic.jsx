/**
 * Texte réservé aux lecteurs d'écran
 *
 * Les liens « Lire » se ressemblent à l'écran. `VisuallyHidden` complète chacun d'un
 * intitulé que seuls les lecteurs d'écran annoncent.
 *
 * @item visually-hidden
 */

// Importation des modules
import VisuallyHidden from '@/components/common/VisuallyHidden/VisuallyHidden';

const REPORTS = ['Rapport sur le PIB', 'Rapport sur la consommation'];

const VisuallyHiddenBasic = () => (
  <ul style={{ display: 'grid', gap: 'var(--spacing-sm)', margin: 0, padding: 0, listStyle: 'none' }}>
    {REPORTS.map((report) => (
      <li key={report} style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--spacing-xl)' }}>
        <span>{report}</span>
        <a href="#rapport" style={{ textDecoration: 'underline' }}>
          Lire<VisuallyHidden> : {report}</VisuallyHidden>
        </a>
      </li>
    ))}
  </ul>
);

export default VisuallyHiddenBasic;
