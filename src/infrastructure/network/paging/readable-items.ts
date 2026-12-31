import type { Failure, Result } from '@shared-kernel/core';

/**
 * The items of a list a mapper can read, in order; the others are left out.
 *
 * @remarks
 * - **One odd row must not empty a list.** A row the domain refuses is a `Failure`;
 *   a row that is `null`, or lacks a field the mapper reads, makes it throw. Both
 *   are one missing row, not a list nobody can open.
 */
export const readableItems = <D, T>(items: readonly D[], mapItem: (item: D) => Result<T, Failure>): T[] => {
  const readable: T[] = [];
  for (const item of items) {
    try {
      const mapped = mapItem(item);
      if (mapped.ok) readable.push(mapped.value);
    } catch {
      continue;
    }
  }
  return readable;
};
