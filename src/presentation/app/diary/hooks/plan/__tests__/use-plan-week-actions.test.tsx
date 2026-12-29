/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { mealPlanEntryOf } from '@domain/meal-plan/__fixtures__/meal-plan-entry-of';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { en } from '@presentation/i18n/locales/en';
import { usePlanWeekActions } from '@presentation/app/diary/hooks/plan/use-plan-week-actions';

const week = CalendarDate.of(2026, 10, 12);

const setup = (store: Record<string, jest.Mock>) => {
  const hook = renderHookIn(() => usePlanWeekActions(week), { mealPlanStore: createStore(() => store) } as unknown as Partial<ApplicationStores>);
  return hook;
};
const flush = () => act(async () => undefined);

describe('usePlanWeekActions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    toastStore.getState().clear();
  });

  it('copies last week into this one and says how many meals came across', async () => {
    const copyPreviousWeek = jest.fn(async () => ok({ copied: 5 }));
    setup({ copyPreviousWeek }).current.copyLastWeek();
    await flush();
    expect(copyPreviousWeek).toHaveBeenCalledWith(week);
    expect(toastStore.getState().toasts[0]?.message).toContain('5');
  });

  it('says there was nothing to copy when last week was empty', async () => {
    setup({ copyPreviousWeek: jest.fn(async () => ok({ copied: 0 })) }).current.copyLastWeek();
    await flush();
    expect(toastStore.getState().toasts[0]?.message).toBe(en.mealPlan.nothingToCopy);
  });

  it('shows the failure when copying is refused', async () => {
    const failure = new NetworkFailure();
    setup({ copyPreviousWeek: jest.fn(async () => fail(failure)) }).current.copyLastWeek();
    await flush();
    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(toastStore.getState().toasts).toHaveLength(0);
  });

  it('clears the week and offers Undo that plans the cleared meals again', async () => {
    const held = [mealPlanEntryOf(), mealPlanEntryOf({ id: 'e2' })];
    const restore = jest.fn(async () => ok(undefined));
    setup({ clearWeek: jest.fn(async () => ok(held)), restore }).current.clearWeek();
    await flush();
    const toast = toastStore.getState().toasts[0];
    expect(toast?.message).toBe(en.mealPlan.weekCleared);
    act(() => toast?.onAction?.());
    await flush();
    expect(restore).toHaveBeenCalledWith(held);
  });

  it('shows the failure when Undo cannot restore the week', async () => {
    const failure = new NetworkFailure();
    setup({ clearWeek: jest.fn(async () => ok([mealPlanEntryOf()])), restore: jest.fn(async () => fail(failure)) }).current.clearWeek();
    await flush();
    act(() => toastStore.getState().toasts[0]?.onAction?.());
    await flush();
    expect(showErrorToast).toHaveBeenCalledWith(failure);
  });

  it('offers no Undo when the week was already empty', async () => {
    setup({ clearWeek: jest.fn(async () => ok([])) }).current.clearWeek();
    await flush();
    const toast = toastStore.getState().toasts[0];
    expect(toast?.message).toBe(en.mealPlan.weekCleared);
    expect(toast?.actionLabel).toBeUndefined();
  });

  it('shows the failure when clearing is refused', async () => {
    const failure = new NetworkFailure();
    setup({ clearWeek: jest.fn(async () => fail(failure)) }).current.clearWeek();
    await flush();
    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(toastStore.getState().toasts).toHaveLength(0);
  });
});
