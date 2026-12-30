/**
 * Recipely's own cross-cutting patterns; the ones any app needs are `Patterns` in shared-kernel.
 *
 * @remarks
 * - **None may carry `g` or `y`**: they are shared instances, and such a pattern keeps `lastIndex` between
 *   calls, so two unrelated callers would corrupt each other's matches.
 */
export const AppPatterns = {
  /** Every leading `#` on an ingredient line, so a heading strips to its label. */
  leadingIngredientGroupMarkers: /^#+/,
  /** A backslash or control character: a browser may normalise it into another origin. Vets a post-login redirect. */
  unsafeRedirectChar: /[\\\u0000-\u001f\u007f]/,
  /** An encoded slash or backslash, refused in a redirect's PATH (a query may carry one legitimately). */
  encodedSlash: /%(2f|5c)/i,
  /** Where a URL's path ends: the query `?` or the fragment `#`. */
  queryOrFragmentStart: /[?#]/,
} as const;
