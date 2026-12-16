import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { ValueConstants } from '@core/constants';
import { ValidationFailure } from '@core/failure';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { BaseValueObject } from '@core/value-object/base-value-object';
import { DiaryLimits } from '@domain/diary/diary-limits';
import { ActivityLevel, type ActivityLevelType } from '@domain/diary/goals/activity-level';
import type { BodyFieldType } from '@domain/diary/goals/body-field';
import { BodyLimits } from '@domain/diary/goals/body-limits';
import type { BodyProfileProps } from '@domain/diary/goals/body-profile-props';
import { BodySex } from '@domain/diary/goals/body-sex';
import { GoalAim, type GoalAimType } from '@domain/diary/goals/goal-aim';
import type { SuggestedGoals } from '@domain/diary/goals/suggested-goals';
import { AtwaterFactors } from '@domain/diary/nutrition/atwater-factors';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { NutritionMacro } from '@domain/recipes/nutrition/nutrition-macro';

/** Mifflin–St Jeor (1990): the weights of kg, cm and years, and the constant per sex. */
const RESTING = { perKg: 10, perCm: 6.25, perYear: 5 } as const;
const SEX_CONSTANT = { [BodySex.Female]: -161, [BodySex.Male]: 5, [BodySex.Unspecified]: -78 } as const;
const ACTIVITY_FACTOR = {
  [ActivityLevel.Sitting]: 1.2,
  [ActivityLevel.Light]: 1.375,
  [ActivityLevel.Moderate]: 1.55,
  [ActivityLevel.Very]: 1.725,
} as const;
const AIM_FACTOR = { [GoalAim.Lose]: 0.85, [GoalAim.Keep]: 1, [GoalAim.Gain]: 1.1 } as const;
const PROTEIN_PER_KG = { [GoalAim.Lose]: 1.6, [GoalAim.Keep]: 1.2, [GoalAim.Gain]: 1.6 } as const;
/** No suggestion goes outside these, whatever the sums say. */
const CALORIES = { min: 1200, max: 4000 } as const;
/** Of the calories. The lower end also keeps the largest suggestion's carbs under the diary's cap. */
const PROTEIN_SHARE = { min: 0.12, max: 0.35 } as const;
const FAT_SHARE = 0.3;
const FIBER_PER_KCAL = 0.014;
const LOW_BMI = 18.5;
const HIGH_BMI = 25;
const CM_PER_METRE = 100;

/**
 * An adult's measurements, and the daily goals they suggest.
 *
 * @remarks
 * - **Nothing here is stored or sent.** It lives while the goals sheet is open.
 * - **A suggestion, not advice**: the sheet says so and every number stays editable.
 * - **Never helps someone underweight lose more**: below BMI 18.5 "lose" answers with the goals that keep weight steady.
 * - **Protein follows the weight at BMI 25 at most**, because body fat does not raise the need for it.
 */
export class BodyProfile extends BaseValueObject<BodyProfileProps> {
  private constructor(props: BodyProfileProps) {
    super(props);
  }

  static create(props: BodyProfileProps): Result<BodyProfile, ValidationFailure> {
    const [field] = BodyProfile.invalidFields(props);
    if (field !== undefined) return fail(new ValidationFailure(DiagnosticMessage.diary.bodyInvalid(field), field));
    return ok(new BodyProfile(props));
  }

  /** Every measurement outside its range, so a form can mark them all at once. */
  static invalidFields(props: Pick<BodyProfileProps, BodyFieldType>): readonly BodyFieldType[] {
    return (Object.keys(BodyLimits) as BodyFieldType[]).filter((field) => {
      const { min, max } = BodyLimits[field];
      return !(props[field] >= min && props[field] <= max);
    });
  }

  suggestGoals(activity: ActivityLevelType, aim: GoalAimType, waterGlasses: number): Result<SuggestedGoals, ValidationFailure> {
    const shouldKeepWeight = aim === GoalAim.Lose && this.bodyMassIndex() < LOW_BMI;
    const followed = shouldKeepWeight ? GoalAim.Keep : aim;
    const calories = this.caloriesFor(activity, followed);
    const proteinFor = (share: number): number => (calories * share) / AtwaterFactors[NutritionMacro.Protein];
    const protein = Math.round(
      Math.min(proteinFor(PROTEIN_SHARE.max), Math.max(proteinFor(PROTEIN_SHARE.min), PROTEIN_PER_KG[followed] * this.proteinWeight())),
    );
    const fat = Math.round((calories * FAT_SHARE) / AtwaterFactors[NutritionMacro.Fat]);
    const left = calories - protein * AtwaterFactors[NutritionMacro.Protein] - fat * AtwaterFactors[NutritionMacro.Fat];
    const goals = NutritionGoals.create({
      calories,
      protein,
      fat,
      carbs: Math.round(left / AtwaterFactors[NutritionMacro.Carbs]),
      fiber: Math.round(calories * FIBER_PER_KCAL),
      waterGlasses,
    });
    return goals.ok ? ok({ goals: goals.value, keepsWeightInstead: shouldKeepWeight }) : goals;
  }

  private caloriesFor(activity: ActivityLevelType, aim: GoalAimType): number {
    const { ageYears, heightCm, weightKg, sex } = this._value;
    const resting = RESTING.perKg * weightKg + RESTING.perCm * heightCm - RESTING.perYear * ageYears + SEX_CONSTANT[sex];
    const step = DiaryLimits.GoalCaloriesStep;
    const rounded = Math.round((resting * ACTIVITY_FACTOR[activity] * AIM_FACTOR[aim]) / step) * step;
    return Math.min(CALORIES.max, Math.max(CALORIES.min, rounded));
  }

  private bodyMassIndex(): number {
    return this._value.weightKg / this.squareMetres();
  }

  private proteinWeight(): number {
    return Math.min(this._value.weightKg, HIGH_BMI * this.squareMetres());
  }

  private squareMetres(): number {
    return (this._value.heightCm / CM_PER_METRE) ** ValueConstants.two;
  }
}
