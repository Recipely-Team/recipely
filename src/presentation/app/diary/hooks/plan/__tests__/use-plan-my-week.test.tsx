/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { MealSlot } from '@domain/diary/meal-slot';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { PlanWeekStep } from '@presentation/app/diary/model/plan/plan-week-step';
import { usePlanMyWeek } from '@presentation/app/diary/hooks/plan/use-plan-my-week';

const monday = CalendarDate.of(2026, 10, 12);
const recipe = (id: string) => ({ id, name: id });
const slot = (date: CalendarDate, meal: string, pick: string | null, alternative: string | null) => ({ date, meal, pick: pick === null ? null : recipe(pick), alternative: alternative === null ? null : recipe(alternative) });

const suggestion = (slots: unknown[], poolSize = 10) => ({ weekStart: monday, slots, poolSize });

const setup = (options: { suggestWeek?: jest.Mock; add?: jest.Mock; today?: CalendarDate } = {}) => {
  const suggestWeek = options.suggestWeek ?? jest.fn(async () => ok(suggestion([slot(monday, MealSlot.Dinner, 'a', 'b'), slot(monday.addDays(1), MealSlot.Dinner, 'c', null)])));
  const remove = jest.fn(async () => ok(undefined));
  const add = options.add ?? jest.fn(async (entry: { recipeId: string }) => ok({ id: `entry-${entry.recipeId}` }));
  const mealPlanStore = createStore(() => ({ suggestWeek, add, remove }));
  const hook = renderHookIn(() => usePlanMyWeek(monday, options.today ?? monday), { mealPlanStore } as unknown as Partial<ApplicationStores>);
  return { hook, suggestWeek, add, remove };
};
const flush = () => act(async () => undefined);

describe('usePlanMyWeek', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    toastStore.getState().clear();
  });

  it('starts closed with dinner chosen, and opens on the meals step', () => {
    const { hook } = setup();
    expect(hook.current.visible).toBe(false);
    expect([...hook.current.meals]).toEqual([MealSlot.Dinner]);
    act(() => hook.current.open());
    expect(hook.current.visible).toBe(true);
    expect(hook.current.step).toBe(PlanWeekStep.Meals);
    act(() => hook.current.close());
    expect(hook.current.visible).toBe(false);
  });

  it('adds and removes meals from the choice', () => {
    const { hook } = setup();
    act(() => hook.current.toggleMeal(MealSlot.Lunch));
    expect(hook.current.meals.has(MealSlot.Lunch)).toBe(true);
    act(() => hook.current.toggleMeal(MealSlot.Lunch));
    expect(hook.current.meals.has(MealSlot.Lunch)).toBe(false);
  });

  it('asks for the chosen meals in day order and moves on to the proposal', async () => {
    const { hook, suggestWeek } = setup();
    act(() => hook.current.toggleMeal(MealSlot.Breakfast));
    act(() => hook.current.showPlan());
    await flush();
    expect(suggestWeek).toHaveBeenCalledWith(monday, [MealSlot.Breakfast, MealSlot.Dinner], expect.any(Number));
    expect(hook.current.step).toBe(PlanWeekStep.Proposal);
    expect(hook.current.loading).toBe(false);
  });

  it('shows the failure and stays on the meals step when the suggestion fails', async () => {
    const failure = new NetworkFailure();
    const { hook } = setup({ suggestWeek: jest.fn(async () => fail(failure)) });
    act(() => hook.current.showPlan());
    await flush();
    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(hook.current.step).toBe(PlanWeekStep.Meals);
    expect(hook.current.loading).toBe(false);
  });

  it('groups the proposal by day and counts the meals it would add', async () => {
    const { hook } = setup();
    act(() => hook.current.showPlan());
    await flush();
    expect(hook.current.days.map((d) => d.rows.length)).toEqual([1, 1]);
    expect(hook.current.addCount).toBe(2);
    expect(hook.current.emptyPool).toBe(false);
  });

  it('puts two meals of the same day under one heading', async () => {
    const both = jest.fn(async () => ok(suggestion([slot(monday, MealSlot.Lunch, 'a', null), slot(monday, MealSlot.Dinner, 'b', null)])));
    const { hook } = setup({ suggestWeek: both });
    act(() => hook.current.showPlan());
    await flush();
    expect(hook.current.days).toHaveLength(1);
    expect(hook.current.days[0]?.rows).toHaveLength(2);
  });

  it('leaves out days that have already passed', async () => {
    const { hook } = setup({ today: monday.addDays(1) });
    act(() => hook.current.showPlan());
    await flush();
    expect(hook.current.days).toHaveLength(1);
    expect(hook.current.addCount).toBe(1);
  });

  it('does not count a slot the server found no recipe for', async () => {
    const { hook } = setup({ suggestWeek: jest.fn(async () => ok(suggestion([slot(monday, MealSlot.Dinner, null, null)]))) });
    act(() => hook.current.showPlan());
    await flush();
    expect(hook.current.days).toHaveLength(1);
    expect(hook.current.addCount).toBe(0);
  });

  it('flags an empty recipe pool', async () => {
    const { hook } = setup({ suggestWeek: jest.fn(async () => ok(suggestion([], 0))) });
    expect(hook.current.emptyPool).toBe(false);
    act(() => hook.current.showPlan());
    await flush();
    expect(hook.current.emptyPool).toBe(true);
  });

  it('swaps a slot to its alternative and back, and ignores a swap where there is none', async () => {
    const { hook } = setup();
    act(() => hook.current.showPlan());
    await flush();
    const [first, second] = hook.current.days.flatMap((d) => d.rows);
    expect(first?.shown?.id).toBe('a');
    act(() => hook.current.toggleSwap(first?.key ?? ''));
    expect(hook.current.days[0]?.rows[0]).toMatchObject({ swapped: true, shown: { id: 'b' }, other: { id: 'a' } });
    act(() => hook.current.toggleSwap(first?.key ?? ''));
    expect(hook.current.days[0]?.rows[0]?.shown?.id).toBe('a');
    act(() => hook.current.toggleSwap(second?.key ?? ''));
    expect(hook.current.days[1]?.rows[0]).toMatchObject({ swapped: false, shown: { id: 'c' } });
  });

  it('shuffles with a new seed and forgets earlier swaps', async () => {
    const { hook, suggestWeek } = setup();
    act(() => hook.current.showPlan());
    await flush();
    const key = hook.current.days[0]?.rows[0]?.key ?? '';
    act(() => hook.current.toggleSwap(key));
    act(() => hook.current.shuffle());
    await flush();
    expect(suggestWeek).toHaveBeenCalledTimes(2);
    expect(hook.current.days[0]?.rows[0]?.swapped).toBe(false);
  });

  it('goes back to choosing meals with Change', async () => {
    const { hook } = setup();
    act(() => hook.current.showPlan());
    await flush();
    act(() => hook.current.change());
    expect(hook.current.step).toBe(PlanWeekStep.Meals);
  });

  it('adds every proposed meal, closes the sheet and offers Undo that removes them again', async () => {
    const { hook, add, remove } = setup();
    act(() => hook.current.open());
    act(() => hook.current.showPlan());
    await flush();
    act(() => hook.current.add());
    await flush();
    expect(add).toHaveBeenCalledTimes(2);
    expect(hook.current.visible).toBe(false);
    expect(hook.current.adding).toBe(false);
    const toast = toastStore.getState().toasts[0];
    expect(toast?.message).toContain('2');
    act(() => toast?.onAction?.());
    await flush();
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it('adds the swapped recipe when the user swapped a slot', async () => {
    const { hook, add } = setup();
    act(() => hook.current.showPlan());
    await flush();
    act(() => hook.current.toggleSwap(hook.current.days[0]?.rows[0]?.key ?? ''));
    act(() => hook.current.add());
    await flush();
    expect((add.mock.calls[0] as unknown as [{ recipeId: string }])[0].recipeId).toBe('b');
  });

  it('stops at the first refusal, keeps what was added, and says so', async () => {
    const failure = new NetworkFailure();
    const add = jest.fn().mockResolvedValueOnce(ok({ id: 'e1' })).mockResolvedValueOnce(fail(failure));
    const { hook } = setup({ add });
    act(() => hook.current.showPlan());
    await flush();
    act(() => hook.current.add());
    await flush();
    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(toastStore.getState().toasts[0]?.message).toContain('1');
  });

  it('shows no Undo when nothing could be added', async () => {
    const failure = new NetworkFailure();
    const { hook } = setup({ add: jest.fn(async () => fail(failure)) });
    act(() => hook.current.showPlan());
    await flush();
    act(() => hook.current.add());
    await flush();
    expect(toastStore.getState().toasts).toHaveLength(0);
    expect(hook.current.visible).toBe(false);
  });
});
