import { Chars, Numbers } from '@shared-kernel/core';
import type { TranslationsType } from '@presentation/i18n';
import { HouseholdCopyToken } from '@presentation/base/utils/household/household-copy-token';

/** "Ada, Ben and Cem". Functions as replacements, so a `$&` in a name stays as written. */
export const nameList = (t: TranslationsType, names: readonly string[]): string => {
  const last = names.at(Numbers.minusOne);
  if (last === undefined || names.length === Numbers.one) return last ?? Chars.empty;
  const first = names.slice(Numbers.zero, Numbers.minusOne).join(Chars.commaSpace);
  return t.household.pair.replace(HouseholdCopyToken.first, () => first).replace(HouseholdCopyToken.last, () => last);
};
