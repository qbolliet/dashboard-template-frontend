/**
 * Infobulle positionnée
 *
 * `Tooltip` enveloppe n'importe quel enfant focalisable et l'annonce au
 * survol comme au focus clavier. `position` place le panneau sur l'un des
 * quatre côtés.
 *
 * @item tooltip
 */

// Importation des modules
import Tooltip from '@/components/filter/Tooltip/Tooltip';

const TooltipBasic = () => (
  // Le paragraphe garde l'ancre à la largeur du bouton : posée directement dans une
  // colonne flex, elle s'étirerait et la bulle se centrerait sur toute la colonne.
  // Le texte centré laisse à la bulle de la place de chaque côté.
  <p style={{ textAlign: 'center' }}>
    <Tooltip content="Part du PIB, en pourcentage" position="top">
      <button type="button">Dette publique</button>
    </Tooltip>
  </p>
);

export default TooltipBasic;
