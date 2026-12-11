'use client';

/**
 * Carte-bouton
 *
 * Passer `onClick` sans `href` fait rendre la carte en `<article role="button">` :
 * elle devient activable au clavier (Entrée au keydown, Espace au keyup, comme un
 * `<button>` natif) en plus du clic souris. Le chiffre affiché EST le nombre
 * d'activations, ce qui rend visible les deux modes d'activation.
 *
 * @item stat-card
 * @item utils-locale
 */

// Importation des modules
import { useState } from 'react';
import StatCard from '@/components/ui/StatCard/StatCard';
import { ChartIcon } from '@/components/icons';
import { intlLocaleFor } from '@/utils/locale/formats';

const StatCardButton = ({ locale, dictionary } = {}) => {
  // Nombres dans les conventions de la langue : séparateurs, devise, pourcent.
  const intlLocale = intlLocaleFor(locale);

  const [activations, setActivations] = useState(0);

  return (
    // Branche onClick : rendue en <article role="button">, activable au clavier.
    <StatCard
      summaryLabel={dictionary?.statCard?.summary}
      title="Carte bouton (onClick)"
      value={activations}
      format={{ unit: 'activations', locale: intlLocale }}
      onClick={() => setActivations((n) => n + 1)}
      icon={<ChartIcon />}
      iconTone="warning"
      footerTitle="Cliquez, ou Tab puis Entrée / Espace"
      footerNote="Le chiffre compte les activations"
    />
  );
};

export default StatCardButton;
