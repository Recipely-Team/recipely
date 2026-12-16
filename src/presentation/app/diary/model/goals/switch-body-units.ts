import { CharConstants } from '@core/constants';
import { BodyUnits } from '@domain/diary/goals/body-units';
import type { BodyForm } from '@presentation/app/diary/model/goals/body-form';
import { readBodyForm } from '@presentation/app/diary/model/goals/read-body-form';

const whole = (value: number): string => (Number.isFinite(value) ? String(Math.round(value)) : CharConstants.empty);

/** The same answers in the other units, so switching never loses what was typed. */
export const switchBodyUnits = (form: BodyForm, isImperial: boolean): BodyForm => {
  if (isImperial === form.isImperial) return form;
  const { heightCm, weightKg } = readBodyForm(form);
  const { feet, inches } = BodyUnits.toFeetAndInches(heightCm);
  return {
    ...form,
    isImperial,
    values: isImperial
      ? { ...form.values, feet: whole(feet), inches: whole(inches), pounds: whole(BodyUnits.toPounds(weightKg)) }
      : { ...form.values, cm: whole(heightCm), kg: whole(weightKg) },
  };
};
