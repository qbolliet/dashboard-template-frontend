/**
 * Carte-lien
 *
 * Passer `href` fait rendre la carte en `<Link>` (next/link) plutôt qu'en
 * `<article>` : elle devient focusable nativement au clavier (Tab, anneau de
 * focus) sans aucune gestion de touche à écrire soi-même — c'est le comportement
 * natif de `<a href>`.
 *
 * @item stat-card
 * @item utils-locale
 */

// Importation des modules
import StatCard from '@/components/ui/StatCard/StatCard';
import { PulseIcon } from '@/components/icons';
import { intlLocaleFor } from '@/utils/locale/formats';

const StatCardLink = ({ locale, dictionary } = {}) => {
  // Nombres dans les conventions de la langue : séparateurs, devise, pourcent.
  const intlLocale = intlLocaleFor(locale);

  return (
    // Branche href : rendue en <Link>, focusable nativement (Tab, anneau de focus).
    <StatCard
      summaryLabel={dictionary?.statCard?.summary}
      title="Disponibilité"
      value={99.98}
      format={{ style: 'percent', decimals: 2, locale: intlLocale }}
      href="#"
      icon={<PulseIcon />}
      iconTone="positive"
      badge={{ value: 'SLA', tone: 'positive', showArrow: false }}
      footerTitle="Voir le détail →"
      footerNote="Survolez, ou Tab pour l'anneau de focus"
    />
  );
};

export default StatCardLink;
