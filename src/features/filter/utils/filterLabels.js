/**
 * Builds the `labels` object of the filter components from a dictionary.
 *
 * `<MultiCriterionMenu>` and `<CriterionMenu>` forward a single flat object to all of
 * their controls, so the namespaces of those controls are merged into it.
 *
 * @param {Object} [dictionary] - A full dictionary, keyed by namespace. Without one, the
 *   result is empty and every control keeps its English defaults.
 * @returns {Object} The `selectMenu`, `calendar`, `typeAwareInput`, `constraintField`
 *   and `filter` namespaces in one object.
 */
export const filterLabels = (dictionary) => ({
  ...dictionary?.selectMenu,
  ...dictionary?.calendar,
  ...dictionary?.typeAwareInput,
  ...dictionary?.constraintField,
  // En dernier : `filter` l'emporte sur une clé homonyme (`valid`, aussi présente
  // dans `typeAwareInput`).
  ...dictionary?.filter,
});
