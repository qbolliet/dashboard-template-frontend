/**
 * Builds the `labels` object of the filter menu from the site dictionary.
 *
 * `<MultiCriterionMenu>` forwards a single flat object to all of its controls, so the
 * namespaces of those controls are merged into it.
 *
 * @param {Object} dictionary - The full dictionary of the current locale.
 * @returns {Object} The `selectMenu`, `calendar`, `typeAwareInput`, `constraintField`
 *   and `filter` namespaces in one object.
 */
export const filterLabels = (dictionary) => ({
    ...dictionary.selectMenu,
    ...dictionary.calendar,
    ...dictionary.typeAwareInput,
    ...dictionary.constraintField,
    // En dernier : `filter` l'emporte sur une clé homonyme (`valid`, aussi présente
    // dans `typeAwareInput`).
    ...dictionary.filter,
});
