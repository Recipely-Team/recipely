/**
 * The add-to-plan sheet: closed without a request, the recipe picker when no recipe came along,
 * the details step with a calorie-aware button once one is chosen, and "Change" only when the
 * recipe was not fixed by the page the sheet was opened from.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn() }));
// The picker has its own suite; here it only needs to hand a hit back.
jest.mock('@presentation/base/widgets/meal-plan/plan-pick-step', () => ({
  PlanPickStep: (props: { onChoose: (hit: unknown) => void }) => jest.requireActual<typeof import('react')>('react').createElement('pick-step', { onChoose: props.onChoose }),
}));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { ok } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import { hitOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { MealSlot } from '@domain/diary/meal-slot';
import { AddToPlanSheet } from '@presentation/base/widgets/meal-plan/add-to-plan-sheet';
import type { AddToPlanRequest } from '@presentation/base/widgets/meal-plan/model/add-to-plan-request';
import type { PlanRecipeChoice } from '@presentation/base/widgets/meal-plan/model/plan-recipe-choice';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';
import { pinDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const today = CalendarDate.today();
const choice = (over: Partial<PlanRecipeChoice> = {}): PlanRecipeChoice => ({ id: 'r1', name: 'Menemen', imageUrl: null, caloriesPerServing: 300, meal: MealSlot.Breakfast, ...over });
const request = (over: Partial<AddToPlanRequest> = {}): AddToPlanRequest => ({ recipe: choice(), date: today, meal: null, ...over });

const mount = (initial: AddToPlanRequest | null) => {
  const add = jest.fn(async () => ok(undefined));
  const onClose = jest.fn();
  const mealPlanStore = createStore(() => ({ add }));
  const view = renderComponent(<AddToPlanSheet request={initial} onClose={onClose} />, { mealPlanStore } as unknown as Partial<ApplicationStores>);
  return { add, onClose, ...view };
};

const picker = (root: ReturnType<typeof renderComponent>['root']) => root.findAll((n) => (n as unknown as { type: unknown }).type === 'pick-step');

describe('AddToPlanSheet', () => {
  it('shows nothing to add while it has no request', () => {
    const { root } = mount(null);

    expect(textContent(root)).not.toContain(t().mealPlan.addToPlanKcal.replace('{k}', '300'));
    expect(picker(root)).toHaveLength(0);
  });

  it('opens on the recipe picker, with no add button, when no recipe came along', () => {
    const { root } = mount(request({ recipe: null }));

    expect(picker(root)).toHaveLength(1);
    expect(textContent(root).some((line) => line.startsWith(t().mealPlan.addToPlan + ' ·'))).toBe(false);
  });

  it('moves from the picker to the details of the chosen recipe, which can still be changed', () => {
    const { root } = mount(request({ recipe: null }));

    act(() => (picker(root)[0]?.props['onChoose'] as (hit: unknown) => void)(hitOf('a')));

    expect(textContent(root)).toEqual(expect.arrayContaining(['Recipe a', t().mealPlan.addToPlanKcal.replace('{k}', '300'), t().mealPlan.change]));
    expect(picker(root)).toHaveLength(0);

    pressByText(root, t().mealPlan.change);

    expect(picker(root)).toHaveLength(1);
  });

  it('names the calories for the servings on the add button of a recipe fixed by its page, without a Change link', () => {
    const { root } = mount(request());

    expect(textContent(root)).toContain(t().mealPlan.addToPlanKcal.replace('{k}', '300'));
    expect(textContent(root)).not.toContain(t().mealPlan.change);
  });

  it('shows a plain add button when the recipe has no calories', () => {
    const { root } = mount(request({ recipe: choice({ caloriesPerServing: null }) }));

    expect(textContent(root)).toContain(t().mealPlan.addToPlan);
    expect(textContent(root).some((line) => line.includes('kcal') && line.startsWith(t().mealPlan.addToPlan))).toBe(false);
  });

  it('adds the recipe to the chosen day and closes', async () => {
    const { root, add, onClose } = mount(request());

    await act(async () => pressByText(root, t().mealPlan.addToPlanKcal.replace('{k}', '300')));

    expect(add).toHaveBeenCalledWith(expect.objectContaining({ recipeId: 'r1', meal: MealSlot.Breakfast }), expect.anything());
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
