import { BodyLimits } from '@domain/diary/goals/body-limits';
import type { BodyFieldType } from '@domain/diary/goals/body-field';
import { BodyUnits } from '@domain/diary/goals/body-units';
import { formatWholeNumber } from '@presentation/base/utils/diary/format-whole-number';
import type { TranslationsType } from '@presentation/i18n/translations';

/** What to say under a measurement that cannot be used: the range it has to be in, in the units on screen. */
export const bodyRangeText = (t: TranslationsType, locale: string, field: BodyFieldType, isImperial: boolean): string => {
  const strings = t.diary.workOut;
  const { min, max } = BodyLimits[field];
  const say = (from: number, to: number, unit: string): string =>
    strings.range
      .replace('{a}', formatWholeNumber(Math.ceil(from), locale))
      .replace('{b}', formatWholeNumber(Math.floor(to), locale))
      .replace('{u}', unit);
  if (field === 'ageYears') return strings.adultsOnly;
  if (field === 'heightCm') {
    if (!isImperial) return say(min, max, strings.units.cm);
    const oneFoot = BodyUnits.toCm(1, 0);
    return say(min / oneFoot, max / oneFoot, strings.units.feet);
  }
  return isImperial ? say(BodyUnits.toPounds(min), BodyUnits.toPounds(max), strings.units.pounds) : say(min, max, strings.units.kg);
};
