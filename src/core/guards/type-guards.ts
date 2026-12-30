/**
 * True for a multipart body. Guarded on the global too: `FormData` does not
 * exist in every runtime the code is parsed in (SSR of the web export), and an
 * `instanceof` against a missing global throws rather than returning false.
 */
export const isFormData = (value: unknown): boolean =>
  typeof FormData !== 'undefined' && value instanceof FormData;

/**
 * `{ ...optional('bio', dto.bio) }` — the key appears only when the value does.
 *
 * `exactOptionalPropertyTypes` is on, so an optional field cannot simply be
 * assigned `undefined`; every mapper was spelling the conditional spread out by
 * hand, which put the field name in the object twice and read as a puzzle
 * rather than as "this one is optional".
 */
export const optional = <K extends string, T>(
  key: K,
  value: T | undefined | null | '',
): Partial<Record<K, T>> => (value ? ({ [key]: value } as Record<K, T>) : {});
