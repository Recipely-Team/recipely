import { ValueConstants } from '@core/constants';
import type { BodyProfileProps } from '@domain/diary/goals/body-profile-props';
import { BodyUnits } from '@domain/diary/goals/body-units';
import { parseDecimalInput } from '@presentation/base/utils/diary/parse-decimal-input';
import type { BodyForm } from '@presentation/app/diary/model/goals/body-form';

/** The typed answers as measurements; an empty or unreadable box is `NaN`, which the domain refuses. */
export const readBodyForm = ({ values, isImperial, sex }: BodyForm): BodyProfileProps => {
  const read = (text: string): number => parseDecimalInput(text) ?? Number.NaN;
  return {
    ageYears: read(values.age),
    heightCm: isImperial ? BodyUnits.toCm(read(values.feet), parseDecimalInput(values.inches) ?? ValueConstants.zero) : read(values.cm),
    weightKg: isImperial ? BodyUnits.toKg(read(values.pounds)) : read(values.kg),
    sex,
  };
};
