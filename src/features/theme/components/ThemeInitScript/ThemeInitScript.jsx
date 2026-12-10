import { THEME_INIT_SCRIPT } from '@/features/theme/utils/themeInitScript';

/**
 * Inline script that sets `data-theme` on `<html>` before the first paint.
 *
 * Server component: render it inside the `<head>` of the root layout, and put
 * `suppressHydrationWarning` on `<html>`, whose `data-theme` the script sets before
 * hydration. `ThemeProvider` then reads that attribute.
 *
 * @returns {JSX.Element} The `<script>` element.
 */
const ThemeInitScript = () => (
    // Script inline et synchrone : il doit s'exécuter avant le premier paint (cf.
    // utils/themeInitScript.js pour le détail de ce qu'il fait).
    <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
);

export default ThemeInitScript;
