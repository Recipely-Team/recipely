import { Numbers, type Failure, type Result } from '@shared-kernel/core';

/**
 * The items of a list a mapper can read, in order; the others are left out.
 *
 * @remarks
 * - **One odd row must not empty a list.** A row the domain refuses is a `Failure`;
 *   a row that is `null`, or lacks a field the mapper reads, makes it throw. Both
 *   are one missing row, not a list nobody can open.
 * - **A list with no readable row at all is thrown**, not shown as empty: the change is on the
 *   server's side, and `withFailuresForThrows` reports it and offers Retry.
 */
export const readableItems = <D, T>(items: readonly D[], mapItem: (item: D) => Result<T, Failure>): T[] => {
  const readable: T[] = [];
  let firstThrown: unknown;
  for (const item of items) {
    try {
      const mapped = mapItem(item);
      if (mapped.ok) readable.push(mapped.value);
    } catch (error) {
      firstThrown ??= error;
    }
  }
  if (firstThrown !== undefined && readable.length === Numbers.zero) throw firstThrown;
  return readable;
};
