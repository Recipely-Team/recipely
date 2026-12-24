/**
 * The Daily goals fields: ±50 kcal steps that stop at the limits, each macro's share of the
 * calories, the hint and the warning once the macros drift from the calorie goal, and the work-out
 * prompt that turns into a note once it has filled the fields.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);

import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { GoalsFields } from '@presentation/app/diary/body/goals/goals-fields';
import type { GoalsForm } from '@presentation/app/diary/model/goals-form';
import type { GoalsWorkOut } from '@presentation/app/diary/model/goals/goals-work-out';
import { isLabelDisabled, pressByLabel, pressByText, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const goalsOf = (over: Partial<{ calories: number; protein: number; carbs: number; fat: number; fiber: number }> = {}): NutritionGoals => {
  const created = NutritionGoals.create({ ...NutritionGoals.defaults().value, ...over });
  if (!created.ok) throw new Error(created.failure.message);
  return created.value;
};

const formOf = (goals: NutritionGoals | null, over: Partial<GoalsForm> = {}): GoalsForm => {
  const base = goals ?? NutritionGoals.defaults();
  return {
    values: { calories: String(base.calories), protein: String(base.protein), carbs: String(base.carbs), fat: String(base.fat), fiber: String(base.fiber) },
    setField: jest.fn(),
    stepCalories: jest.fn(),
    resetToDefaults: jest.fn(),
    fill: jest.fn(),
    waterGlasses: 8,
    candidate: goals,
    isSaving: false,
    save: jest.fn(),
    ...over,
  };
};

const workOutOf = (over: Partial<GoalsWorkOut> = {}): GoalsWorkOut => ({ note: null, ask: jest.fn(), ...over }) as unknown as GoalsWorkOut;

describe('GoalsFields', () => {
  it('steps the calorie goal down and up', () => {
    const form = formOf(goalsOf());
    const { root } = renderComponent(<GoalsFields form={form} workOut={workOutOf()} />);

    pressByLabel(root, t().diary.fewerCalories);
    pressByLabel(root, t().diary.moreCalories);

    expect(form.stepCalories).toHaveBeenNthCalledWith(1, -1);
    expect(form.stepCalories).toHaveBeenNthCalledWith(2, 1);
  });

  it('cannot step below the minimum or above the maximum calorie goal', () => {
    const low = renderComponent(<GoalsFields form={formOf(goalsOf({ calories: 500 }), { values: { calories: '500', protein: '120', carbs: '250', fat: '65', fiber: '28' } })} workOut={workOutOf()} />);
    const high = renderComponent(<GoalsFields form={formOf(goalsOf({ calories: 6000 }), { values: { calories: '6000', protein: '120', carbs: '250', fat: '65', fiber: '28' } })} workOut={workOutOf()} />);

    expect(isLabelDisabled(low.root, t().diary.fewerCalories)).toBe(true);
    expect(isLabelDisabled(low.root, t().diary.moreCalories)).toBe(false);
    expect(isLabelDisabled(high.root, t().diary.moreCalories)).toBe(true);
  });

  it('treats an unreadable calorie field as zero rather than crashing', () => {
    const { root } = renderComponent(<GoalsFields form={formOf(null, { values: { calories: 'abc', protein: '1', carbs: '1', fat: '1', fiber: '1' } })} workOut={workOutOf()} />);

    expect(textContent(root)).toContain(t().nutrition.protein);
  });

  it('writes what is typed into the calorie field', () => {
    const form = formOf(goalsOf());
    const { root } = renderComponent(<GoalsFields form={form} workOut={workOutOf()} />);

    typeIntoLabel(root, t().nutrition.calories, '2300');

    expect(form.setField).toHaveBeenCalledWith('calories', '2300');
  });

  it('shows each macro\'s share of the calories and the hint once the goals are valid, with no warning when they agree', () => {
    const goals = goalsOf({ calories: 2000, protein: 125, carbs: 250, fat: 55, fiber: 28 });
    const { root } = renderComponent(<GoalsFields form={formOf(goals)} workOut={workOutOf()} />);
    const lines = textContent(root);

    expect(lines.some((line) => line.includes('25%'))).toBe(true);
    expect(lines.some((line) => line.startsWith('Protein, carbs and fat add up'))).toBe(true);
    expect(lines).not.toContain(t().diary.goalsWarning);
  });

  it('warns when the macros are more than 10% off the calorie goal', () => {
    const goals = goalsOf({ calories: 2000, protein: 300, carbs: 400, fat: 100, fiber: 28 });
    const { root } = renderComponent(<GoalsFields form={formOf(goals)} workOut={workOutOf()} />);

    expect(textContent(root)).toContain(t().diary.goalsWarning);
  });

  it('shows no hint, shares or warning while the typed goals are not valid', () => {
    const { root } = renderComponent(<GoalsFields form={formOf(null)} workOut={workOutOf()} />);

    expect(textContent(root)).not.toContain(t().diary.goalsWarning);
    expect(textContent(root).some((line) => line.startsWith('Protein, carbs and fat add up'))).toBe(false);
  });

  it('offers to work the goals out, and shows its note instead once it has', () => {
    const asking = workOutOf();
    const first = renderComponent(<GoalsFields form={formOf(goalsOf())} workOut={asking} />);
    const done = renderComponent(<GoalsFields form={formOf(goalsOf())} workOut={workOutOf({ note: 'Worked out for 70 kg' })} />);

    expect(textContent(first.root)).toContain(t().diary.workOut.title);
    pressByText(first.root, t().diary.workOut.title);
    expect(asking.ask).toHaveBeenCalledTimes(1);
    expect(textContent(done.root)).not.toContain(t().diary.workOut.title);
    expect(textContent(done.root)).toContain('Worked out for 70 kg');
  });
});
