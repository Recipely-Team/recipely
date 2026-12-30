import { isString, Numbers } from '@shared-kernel/core';

/** The step index a `?step=3` in the address asks for; the first step for none or nonsense. */
export const stepFromParam = (param: unknown): number => {
  const step = isString(param) ? Number(param) : Number.NaN;
  return Number.isInteger(step) && step > Numbers.zero ? step - Numbers.one : Numbers.zero;
};
