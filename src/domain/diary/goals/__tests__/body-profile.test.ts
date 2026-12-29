import { ActivityLevel, type ActivityLevelType } from '@domain/diary/goals/activity-level';
import { BodyProfile } from '@domain/diary/goals/body-profile';
import type { BodyProfileProps } from '@domain/diary/goals/body-profile-props';
import { BodySex } from '@domain/diary/goals/body-sex';
import { BodyUnits } from '@domain/diary/goals/body-units';
import { GoalAim, type GoalAimType } from '@domain/diary/goals/goal-aim';

const ADA: BodyProfileProps = { ageYears: 31, heightCm: 168, weightKg: 64, sex: BodySex.Female };

const suggest = (props: Partial<BodyProfileProps>, activity: ActivityLevelType, aim: GoalAimType) => {
  const body = BodyProfile.create({ ...ADA, ...props });
  if (!body.ok) throw new Error(body.failure.message);
  const made = body.value.suggestGoals(activity, aim, 8);
  if (!made.ok) throw new Error(made.failure.message);
  return made.value;
};

describe('BodyProfile', () => {
  it('matches the design board: 1,600 kcal to lose weight, with macros that add up', () => {
    const { goals, keepsWeightInstead } = suggest({}, ActivityLevel.Light, GoalAim.Lose);
    expect(goals.value).toEqual({ calories: 1600, protein: 102, carbs: 179, fat: 53, fiber: 22, waterGlasses: 8 });
    expect(goals.macrosDisagreeWithCalories).toBe(false);
    expect(keepsWeightInstead).toBe(false);
  });

  it('asks for more the more someone moves, and for losing < keeping < gaining', () => {
    const byActivity = Object.values(ActivityLevel).map((level) => suggest({}, level, GoalAim.Keep).goals.calories);
    expect(byActivity).toEqual([...byActivity].sort((a, b) => a - b));
    const [lose, keep, gain] = [GoalAim.Lose, GoalAim.Keep, GoalAim.Gain].map((aim) => suggest({}, ActivityLevel.Light, aim).goals.calories);
    expect(lose).toBeLessThan(keep ?? 0);
    expect(keep).toBeLessThan(gain ?? 0);
  });

  it('lands between female and male when sex is left out', () => {
    const of = (sex: BodyProfileProps['sex']) => suggest({ sex }, ActivityLevel.Light, GoalAim.Keep).goals.calories;
    expect(of(BodySex.Unspecified)).toBeGreaterThan(of(BodySex.Female));
    expect(of(BodySex.Unspecified)).toBeLessThan(of(BodySex.Male));
  });

  it('never helps someone underweight lose more', () => {
    const thin = { heightCm: 175, weightKg: 54 };
    const asked = suggest(thin, ActivityLevel.Light, GoalAim.Lose);
    expect(asked.keepsWeightInstead).toBe(true);
    expect(asked.goals.value).toEqual(suggest(thin, ActivityLevel.Light, GoalAim.Keep).goals.value);
  });

  it('never goes under 1,200 kcal', () => {
    expect(suggest({ ageYears: 90, heightCm: 145, weightKg: 45 }, ActivityLevel.Sitting, GoalAim.Lose).goals.calories).toBe(1200);
  });

  it('gives valid goals at every corner of the allowed range', () => {
    for (const ageYears of [18, 100]) for (const heightCm of [120, 230]) for (const weightKg of [35, 300])
      for (const sex of Object.values(BodySex)) for (const activity of Object.values(ActivityLevel)) for (const aim of Object.values(GoalAim)) {
        const { goals } = suggest({ ageYears, heightCm, weightKg, sex }, activity, aim);
        expect(goals.macrosDisagreeWithCalories).toBe(false);
        expect(goals.carbs).toBeGreaterThan(0);
        expect(goals.calories).toBeLessThanOrEqual(4000);
      }
  });

  it('refuses anyone under 18 and numbers that cannot be a person', () => {
    expect(BodyProfile.create({ ...ADA, ageYears: 17 }).ok).toBe(false);
    expect(BodyProfile.invalidFields({ ageYears: 16, heightCm: 16, weightKg: Number.NaN })).toEqual(['ageYears', 'heightCm', 'weightKg']);
    expect(BodyProfile.invalidFields(ADA)).toEqual([]);
  });
});

describe('BodyUnits', () => {
  it('reads 5 ft 6 in as 167.6 cm and 141 lb as 64 kg', () => {
    expect(BodyUnits.toCm(5, 6)).toBeCloseTo(167.64);
    expect(BodyUnits.toKg(141)).toBeCloseTo(63.96);
    expect(BodyUnits.toPounds(64)).toBeCloseTo(141.1);
  });

  it('never shows twelve inches', () => {
    expect(BodyUnits.toFeetAndInches(182.8)).toEqual({ feet: 6, inches: 0 });
  });
});

describe('BodyProfile.suggestGoals with an impossible water target', () => {
  it('hands the goal refusal back instead of suggesting goals nobody can save', () => {
    const body = BodyProfile.create(ADA);
    if (!body.ok) throw new Error(body.failure.message);

    const made = body.value.suggestGoals(ActivityLevel.Light, GoalAim.Keep, 999);

    expect(made.ok).toBe(false);
  });
});
