/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { MealSlot } from '@domain/diary/meal-slot';
import { mealPlanEntryOf } from '@domain/meal-plan/__fixtures__/meal-plan-entry-of';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { showErrorToast, showSuccessToast } from '@presentation/base/feedback/show-toast';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { RoutePaths } from '@presentation/base/constants';
import { usePlanEntryActions } from '@presentation/app/diary/hooks/plan/use-plan-entry-actions';

const today = CalendarDate.of(2026, 10, 12);

const setup = (overrides: Record<string, jest.Mock> = {}) => {
  const store = {
    setServings: jest.fn(async () => ok(undefined)),
    setEaten: jest.fn(async () => ok(undefined)),
    remove: jest.fn(async () => ok(undefined)),
    restore: jest.fn(async () => ok(undefined)),
    move: jest.fn(async () => ok(undefined)),
    ...overrides,
  };
  const loadDay = jest.fn(async () => undefined);
  const hook = renderHookIn(() => usePlanEntryActions(today), { mealPlanStore: createStore(() => store), diaryStore: createStore(() => ({ loadDay })) } as unknown as Partial<ApplicationStores>);
  return { hook, store, loadDay };
};

const flush = () => act(async () => undefined);

describe('usePlanEntryActions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    toastStore.getState().clear();
  });

  describe('stepServings', () => {
    it('adds half a serving going up and takes half away going down', async () => {
      const { hook, store } = setup();
      const entry = mealPlanEntryOf({ servings: 2 });
      hook.current.stepServings(entry, 1);
      hook.current.stepServings(entry, -1);
      await flush();
      expect(store.setServings.mock.calls.map((c) => (c as unknown as [unknown, { value: number }])[1].value)).toEqual([2.5, 1.5]);
    });

    it('does nothing for an eaten meal, whose servings the diary holds', async () => {
      const { hook, store } = setup();
      hook.current.stepServings(mealPlanEntryOf({ eaten: true }), 1);
      await flush();
      expect(store.setServings).not.toHaveBeenCalled();
    });

    it('does nothing at the lowest serving', async () => {
      const { hook, store } = setup();
      hook.current.stepServings(mealPlanEntryOf({ servings: 0.5 }), -1);
      await flush();
      expect(store.setServings).not.toHaveBeenCalled();
    });

    it('shows the failure when the change is refused', async () => {
      const failure = new NetworkFailure();
      const { hook } = setup({ setServings: jest.fn(async () => fail(failure)) });
      hook.current.stepServings(mealPlanEntryOf(), 1);
      await flush();
      expect(showErrorToast).toHaveBeenCalledWith(failure);
    });

    it('stays quiet when the change succeeds', async () => {
      const { hook } = setup();
      hook.current.stepServings(mealPlanEntryOf(), 1);
      await flush();
      expect(showErrorToast).not.toHaveBeenCalled();
    });
  });

  describe('toggleEaten', () => {
    it('logs a planned meal to the diary, re-reads that day and says so', async () => {
      const { hook, store, loadDay } = setup();
      const entry = mealPlanEntryOf();
      hook.current.toggleEaten(entry);
      await flush();
      expect(store.setEaten).toHaveBeenCalledWith(entry, true, today);
      expect(loadDay).toHaveBeenCalledWith(entry.date);
      expect(showSuccessToast).toHaveBeenCalledTimes(1);
    });

    it('takes an eaten meal back out of the diary', async () => {
      const { hook, store } = setup();
      const entry = mealPlanEntryOf({ eaten: true });
      hook.current.toggleEaten(entry);
      await flush();
      expect(store.setEaten).toHaveBeenCalledWith(entry, false, today);
      expect(showSuccessToast).toHaveBeenCalledTimes(1);
    });

    it('shows the failure and leaves the diary alone when it is refused', async () => {
      const failure = new NetworkFailure();
      const { hook, loadDay } = setup({ setEaten: jest.fn(async () => fail(failure)) });
      hook.current.toggleEaten(mealPlanEntryOf());
      await flush();
      expect(showErrorToast).toHaveBeenCalledWith(failure);
      expect(loadDay).not.toHaveBeenCalled();
      expect(showSuccessToast).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('offers Undo, which plans the same meal again', async () => {
      const { hook, store } = setup();
      const entry = mealPlanEntryOf();
      hook.current.remove(entry);
      await flush();
      const toast = toastStore.getState().toasts[0];
      expect(toast?.actionLabel).toBeDefined();
      act(() => toast?.onAction?.());
      await flush();
      expect(store.restore).toHaveBeenCalledWith([entry]);
      expect(showErrorToast).not.toHaveBeenCalled();
    });

    it('shows the failure when Undo cannot plan it again', async () => {
      const failure = new NetworkFailure();
      const { hook } = setup({ restore: jest.fn(async () => fail(failure)) });
      hook.current.remove(mealPlanEntryOf());
      await flush();
      act(() => toastStore.getState().toasts[0]?.onAction?.());
      await flush();
      expect(showErrorToast).toHaveBeenCalledWith(failure);
    });

    it('shows the failure and no Undo when the removal is refused', async () => {
      const failure = new NetworkFailure();
      const { hook } = setup({ remove: jest.fn(async () => fail(failure)) });
      hook.current.remove(mealPlanEntryOf());
      await flush();
      expect(showErrorToast).toHaveBeenCalledWith(failure);
      expect(toastStore.getState().toasts).toHaveLength(0);
    });
  });

  describe('move', () => {
    it('moves a meal to another day and slot and names both', async () => {
      const { hook, store } = setup();
      const entry = mealPlanEntryOf();
      const day = today.addDays(2);
      hook.current.move(entry, day, MealSlot.Lunch);
      await flush();
      expect(store.move).toHaveBeenCalledWith(entry, day, MealSlot.Lunch);
      expect(showSuccessToast).toHaveBeenCalledWith(expect.stringContaining('Lunch'));
    });

    it('shows the failure when the move is refused', async () => {
      const failure = new NetworkFailure();
      const { hook } = setup({ move: jest.fn(async () => fail(failure)) });
      hook.current.move(mealPlanEntryOf(), today, MealSlot.Lunch);
      await flush();
      expect(showErrorToast).toHaveBeenCalledWith(failure);
      expect(showSuccessToast).not.toHaveBeenCalled();
    });
  });

  it('opens the planned recipe', () => {
    const { hook } = setup();
    hook.current.openRecipe(mealPlanEntryOf({ recipeId: 'abc' }));
    expect(mockPush).toHaveBeenCalledWith(RoutePaths.recipeDetail('abc'));
  });
});
