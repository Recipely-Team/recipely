import { Numbers } from '@shared-kernel/core';

/**
 * The diagonal every gradient on this surface runs along.
 *
 * Declared once because five sibling files drew the same one, and rule 5's test
 * is reuse: naming a value five times is not naming it.
 */
export const assistantGradient = {
  start: { x: Numbers.zero, y: Numbers.zero },
  end: { x: Numbers.one, y: Numbers.one },
} as const;
