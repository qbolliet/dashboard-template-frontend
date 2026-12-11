/**
 * Drapeaux distants uniquement
 *
 * Par défaut, chaque drapeau est cherché dans `public/flags/<iso2>.svg` puis, à défaut,
 * sur flagcdn.com (`defaultFlagSrc`). Passer `flagSrc={flagCdnSrc}` court-circuite le
 * fichier local et ne garde que le CDN, avec le code pays en texte si celui-ci est
 * injoignable. C’est utile pour un site qui ne veut pas
 * embarquer de SVG. `flagSrc` accepte aussi une liste d'URL, essayées dans l'ordre.
 *
 * @item language-switcher
 */

// Importation des modules
import { LanguageSwitcher, flagCdnSrc } from '@/features/i18n/components/LanguageSwitcher';

const LanguageSwitcherLocalFlags = ({ dictionary } = {}) => <LanguageSwitcher flagSrc={flagCdnSrc} labels={dictionary?.localeSwitcher} />;

export default LanguageSwitcherLocalFlags;
