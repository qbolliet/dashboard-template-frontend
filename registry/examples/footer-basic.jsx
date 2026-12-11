/**
 * Pied de page d'un site
 *
 * `copyrightText` porte la mention affichée à côté du logo, et `homeHref` la destination
 * du logo.
 *
 * @item footer
 */

// Importation des modules
import Footer from '@/features/footer/components/Footer/Footer';

const FooterBasic = ({ dictionary } = {}) => (
  <Footer copyrightText="© 2026 Mon observatoire" homeHref="/" labels={dictionary?.footer} />
);

export default FooterBasic;
