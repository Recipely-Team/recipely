import { CharConstants, ValueConstants } from '@core/constants';
import type { TranslationsType } from '@presentation/i18n';
import { HouseholdCopyToken } from '@presentation/base/utils/household/household-copy-token';

/** "Ada, Ben and Cem". Functions as replacements, so a `$&` in a name stays as written. */
export const nameList = (t: TranslationsType, names: readonly string[]): string => {
  const last = names.at(ValueConstants.minusOne);
  if (last === undefined || names.length === ValueConstants.one) return last ?? CharConstants.empty;
  const first = names.slice(ValueConstants.zero, ValueConstants.minusOne).join(CharConstants.commaSpace);
  return t.household.pair.replace(HouseholdCopyToken.first, () => first).replace(HouseholdCopyToken.last, () => last);
};
