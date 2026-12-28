import { ValueConstants } from '@core/constants';
import { isString } from '@core/guards/type-guards';

/** The step index a `?step=3` in the address asks for; the first step for none or nonsense. */
export const stepFromParam = (param: unknown): number => {
  const step = isString(param) ? Number(param) : Number.NaN;
  return Number.isInteger(step) && step > ValueConstants.zero ? step - ValueConstants.one : ValueConstants.zero;
};
