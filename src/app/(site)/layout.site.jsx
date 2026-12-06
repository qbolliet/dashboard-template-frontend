// =================================================================
// LAYOUT (site) — enveloppe du SITE piloté par le manifeste
// =================================================================
// Le groupe (site) n'ajoute AUCUN segment d'URL : il range les routes du site à part de
// celles de la documentation (groupe (docs)). Les deux surfaces ne sont jamais servies
// ensemble : le suffixe `.site.jsx` de ce fichier n'en fait un layout que lorsque
// `SURFACE=site` (cf. SURFACES dans next.config.ts).
//
// CE LAYOUT EST VOLONTAIREMENT VIDE depuis P5.4. Le <Header> et le <Footer> qu'il rendait
// sont descendus dans [locale]/layout.site.jsx, parce qu'ils affichent du texte et
// doivent donc connaître la langue — ce qu'un layout situé AU-DESSUS du segment [locale]
// ne peut pas savoir : `params` n'y est pas fourni.
//
// Il subsiste parce que le groupe a deux enfants aux besoins différents :
//   page.site.jsx           la porte d'entrée qui négocie la langue, SANS chrome —
//                           c'est une page de transit, y afficher un header traduit dans
//                           une langue pas encore choisie serait absurde ;
//   [locale]/…              le site, avec son chrome localisé.
//
// Le <main id="main-content"> n'est ici pour aucune des deux : chaque page pose le sien
// (la route attrape-tout et la page d'entrée), parce qu'il est la cible du lien
// d'évitement rendu par <Header>.

/**
 * Route group boundary of the manifest-driven site.
 *
 * @param {Object} props - Layout props.
 * @param {React.ReactNode} props.children - The rendered route.
 * @returns {React.ReactNode} The route, unwrapped.
 */
const SiteLayout = ({ children }) => children;

export default SiteLayout;
