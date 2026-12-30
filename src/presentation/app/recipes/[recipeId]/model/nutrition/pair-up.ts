import { Numbers } from '@shared-kernel/core';

/** Splits a list into rows of two — the macro grid's two columns. */
export const pairUp = <T>(items: readonly T[]): T[][] => {
  const rows: T[][] = [];
  for (let i = Numbers.zero; i < items.length; i += Numbers.two) {
    rows.push(items.slice(i, i + Numbers.two));
  }
  return rows;
};
