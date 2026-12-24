/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { MealSlot } from '@domain/diary/meal-slot';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { showErrorToast, showSuccessToast } from '@presentation/base/feedback/show-toast';
import type { AddToPlanRequest } from '@presentation/base/widgets/meal-plan/model/add-to-plan-request';
import type { PlanRecipeChoice } from '@presentation/base/widgets/meal-plan/model/plan-recipe-choice';
import { useAddToPlanSheet } from '@presentation/base/hooks/meal-plan/use-add-to-plan-sheet';
import { pinDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const today = CalendarDate.today();
const choice = (over: Partial<PlanRecipeChoice> = {}): PlanRecipeChoice => ({ id: 'r1', name: 'Menemen', imageUrl: null, caloriesPerServing: 300, meal: MealSlot.Breakfast, ...over });
const request = (over: Partial<AddToPlanRequest> = {}): AddToPlanRequest => ({ recipe: choice(), date: today, meal: null, ...over });

const setup = (initial: AddToPlanRequest | null, add: jest.Mock = jest.fn(async () => ok(undefined)), onView?: () => void) => {
  const mealPlanStore = createStore(() => ({ add }));
  const onClose = jest.fn();
  const view = { request: initial };
  const hook = renderHookIn(() => useAddToPlanSheet(view.request, onClose, onView), { mealPlanStore } as unknown as Partial<ApplicationStores>);
  const open = (next: AddToPlanRequest | null) => {
    view.request = next;
    hook.rerender();
  };
  return { hook, add, onClose, open };
};

describe('useAddToPlanSheet — starting a request', () => {
  beforeEach(() => jest.clearAllMocks());

  it('starts closed with dinner and one serving', () => {
    const { hook } = setup(null);
    expect(hook.current.recipe).toBeNull();
    expect(hook.current.isLocked).toBe(false);
    expect(hook.current.meal).toBe(MealSlot.Dinner);
    expect(hook.current.servings.value).toBe(1);
  });

  it('takes the recipe, its suggested meal and a locked picker from a recipe page', () => {
    const { hook } = setup(request());
    expect(hook.current.recipe?.id).toBe('r1');
    expect(hook.current.isLocked).toBe(true);
    expect(hook.current.meal).toBe(MealSlot.Breakfast);
  });

  it('prefers the meal the request names over the recipe\'s suggestion', () => {
    const { hook } = setup(request({ meal: MealSlot.Lunch }));
    expect(hook.current.meal).toBe(MealSlot.Lunch);
  });

  it('falls back to dinner when neither the request nor the recipe names a meal', () => {
    const { hook } = setup(request({ recipe: choice({ meal: null }) }));
    expect(hook.current.meal).toBe(MealSlot.Dinner);
  });

  it('never starts on a day that has passed', () => {
    const { hook } = setup(request({ date: today.addDays(-3) }));
    expect(hook.current.date.value).toBe(today.value);
  });

  it('keeps a future day the request names, and shows its week', () => {
    const future = today.addDays(10);
    const { hook } = setup(request({ date: future }));
    expect(hook.current.date.value).toBe(future.value);
    expect(hook.current.pickerWeek.value).toBe(future.weekStart().value);
  });

  it('starts afresh for each new request, dropping edits from the last one', () => {
    const { hook, open } = setup(request());
    act(() => hook.current.increment());
    act(() => hook.current.setMeal(MealSlot.Snacks));
    open(null);
    open(request({ recipe: choice({ id: 'r2' }) }));
    expect(hook.current.recipe?.id).toBe('r2');
    expect(hook.current.servings.value).toBe(1);
    expect(hook.current.meal).toBe(MealSlot.Breakfast);
  });
});

describe('useAddToPlanSheet — editing the details', () => {
  it('steps the servings and shows the calories for them', () => {
    const { hook } = setup(request());
    expect(hook.current.totalCalories).toBe(300);
    act(() => hook.current.increment());
    expect(hook.current.servings.value).toBe(1.5);
    expect(hook.current.totalCalories).toBe(450);
    act(() => hook.current.decrement());
    act(() => hook.current.decrement());
    expect(hook.current.servings.value).toBe(0.5);
    expect(hook.current.totalCalories).toBe(150);
  });

  it.each([[null], [undefined]])('shows no calories for a recipe without them (%p)', (calories) => {
    const { hook } = setup(request({ recipe: choice({ caloriesPerServing: calories as never }) }));
    expect(hook.current.totalCalories).toBeNull();
  });

  it('shows no calories before a recipe is chosen', () => {
    const { hook } = setup(request({ recipe: null }));
    expect(hook.current.totalCalories).toBeNull();
    expect(hook.current.isLocked).toBe(false);
  });

  it('pages the day picker by whole weeks in both directions', () => {
    const { hook } = setup(request());
    const start = hook.current.pickerWeek;
    act(() => hook.current.pageWeek(1));
    expect(hook.current.pickerWeek.value).toBe(start.addDays(7).value);
    act(() => hook.current.pageWeek(-2));
    expect(hook.current.pickerWeek.value).toBe(start.addDays(-7).value);
  });

  it('changes the day and the meal', () => {
    const { hook } = setup(request());
    const day = today.addDays(2);
    act(() => hook.current.setDate(day));
    act(() => hook.current.setMeal(MealSlot.Lunch));
    expect(hook.current.date.value).toBe(day.value);
    expect(hook.current.meal).toBe(MealSlot.Lunch);
  });

  it('lets the user choose a recipe, adopting its meal only when the request left the meal open', () => {
    const open = setup(request({ recipe: null, meal: null }));
    act(() => open.hook.current.choose(choice({ meal: MealSlot.Lunch })));
    expect(open.hook.current.recipe?.id).toBe('r1');
    expect(open.hook.current.meal).toBe(MealSlot.Lunch);

    const fixed = setup(request({ recipe: null, meal: MealSlot.Snacks }));
    act(() => fixed.hook.current.choose(choice({ meal: MealSlot.Lunch })));
    expect(fixed.hook.current.meal).toBe(MealSlot.Snacks);

    const noSuggestion = setup(request({ recipe: null, meal: null }));
    act(() => noSuggestion.hook.current.choose(choice({ meal: null })));
    expect(noSuggestion.hook.current.meal).toBe(MealSlot.Dinner);
  });

  it('goes back to the picker with Change', () => {
    const { hook } = setup(request({ recipe: null }));
    act(() => hook.current.choose(choice()));
    act(() => hook.current.change());
    expect(hook.current.recipe).toBeNull();
  });
});

describe('useAddToPlanSheet — submitting', () => {
  beforeEach(() => jest.clearAllMocks());

  it('adds nothing before a recipe is chosen', async () => {
    const { hook, add } = setup(request({ recipe: null }));
    await act(async () => hook.current.submit());
    expect(add).not.toHaveBeenCalled();
  });

  it('adds the meal, closes the sheet and names the slot and day', async () => {
    const { hook, add, onClose } = setup(request());
    await act(async () => hook.current.submit());
    expect(add).toHaveBeenCalledTimes(1);
    const [entry] = add.mock.calls[0] as unknown as [{ recipeId: string; meal: string; date: CalendarDate }];
    expect(entry).toMatchObject({ recipeId: 'r1', meal: MealSlot.Breakfast });
    expect(entry.date.value).toBe(today.value);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(showSuccessToast).toHaveBeenCalledWith(expect.stringContaining('Breakfast'), undefined);
    expect(hook.current.isSubmitting).toBe(false);
  });

  it('offers a way to the plan in the toast when the caller gave one', async () => {
    const onView = jest.fn();
    const { hook } = setup(request(), undefined, onView);
    await act(async () => hook.current.submit());
    const [, action] = (showSuccessToast as jest.Mock).mock.calls[0] as [string, { onRetry: () => void; label: string }];
    action.onRetry();
    expect(onView).toHaveBeenCalledTimes(1);
  });

  it('keeps the sheet open and shows the failure when the add fails', async () => {
    const failure = new NetworkFailure();
    const { hook, onClose } = setup(request(), jest.fn(async () => fail(failure)));
    await act(async () => hook.current.submit());
    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(onClose).not.toHaveBeenCalled();
    expect(hook.current.isSubmitting).toBe(false);
  });

  it('drops a second tap while the first add is in flight', async () => {
    let finish!: (value: unknown) => void;
    const add = jest.fn(() => new Promise((resolve) => (finish = resolve)));
    const { hook } = setup(request(), add);
    let first!: Promise<void>;
    act(() => {
      first = hook.current.submit();
    });
    expect(hook.current.isSubmitting).toBe(true);
    await act(async () => hook.current.submit());
    expect(add).toHaveBeenCalledTimes(1);
    await act(async () => {
      finish(ok(undefined));
      await first;
    });
  });
});
