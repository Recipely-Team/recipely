import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { PlanViewKind } from '@presentation/app/diary/model/plan/plan-view-kind';
import { useMealPlanWeek } from '@presentation/app/diary/hooks/plan/use-meal-plan-week';
import { Email } from '@domain/common/email';
import { UserEntity } from '@domain/auth/user-entity';
import { pinDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const email = Email.create('a@b.co');
const user = email.ok ? UserEntity.create({ id: 'u1', email: email.value, displayName: 'Ada' }) : null;
if (user === null || !user.ok) throw new Error('fixture');

const today = CalendarDate.today();

const setup = (options: { signedIn?: boolean; weekState?: unknown; weekStart?: CalendarDate; load?: jest.Mock } = {}) => {
  const load = options.load ?? jest.fn(async () => undefined);
  const loadGoals = jest.fn(async () => undefined);
  const weekStart = options.weekStart ?? today.weekStart();
  const mealPlanStore = createStore(() => ({
    weekStart,
    weeks: options.weekState === undefined ? {} : { [weekStart.value]: options.weekState },
    load,
    showWeek: jest.fn(),
  }));
  const diaryStore = createStore(() => ({ goals: { calories: 1800 }, loadGoals }));
  const authStore = authStoreOf(options.signedIn === false ? null : user.value);
  const hook = renderHookIn(() => useMealPlanWeek(), { authStore, mealPlanStore, diaryStore } as unknown as Partial<ApplicationStores>);
  return { hook, load, loadGoals, mealPlanStore, weekStart };
};

describe('useMealPlanWeek', () => {
  it('asks for nothing while signed out and shows the sign-in card', () => {
    const { hook, load, loadGoals } = setup({ signedIn: false });
    expect(hook.current.view.kind).toBe(PlanViewKind.SignedOut);
    expect(load).not.toHaveBeenCalled();
    expect(loadGoals).not.toHaveBeenCalled();
  });

  it('loads the week and the goals the first time it is shown', () => {
    const { hook, load, loadGoals, weekStart } = setup();
    expect(load).toHaveBeenCalledWith(weekStart);
    expect(loadGoals).toHaveBeenCalled();
    expect(hook.current.goal).toBe(1800);
    expect(hook.current.view.kind).toBe(PlanViewKind.Loading);
  });

  it('does not load a week it already has', () => {
    const { load } = setup({ weekState: { status: StoreStatus.Loaded, week: {} } });
    expect(load).not.toHaveBeenCalled();
  });

  it('selects today on the current week, and the Monday on another week', () => {
    const current = setup();
    expect(current.hook.current.selected.value).toBe(today.value);
    expect(current.hook.current.isCurrentWeek).toBe(true);
    const other = today.addDays(14).weekStart();
    const later = setup({ weekStart: other });
    expect(later.hook.current.selected.value).toBe(other.value);
    expect(later.hook.current.isCurrentWeek).toBe(false);
  });

  it('selects a day on the strip', () => {
    const { hook } = setup();
    const day = today.weekStart().addDays(3);
    act(() => hook.current.select(day));
    expect(hook.current.selected.value).toBe(day.value);
  });

  it('pages a week at a time keeping the same weekday, and jumps back to this week', () => {
    const { hook, mealPlanStore } = setup();
    const show = mealPlanStore.getState().showWeek as jest.Mock;
    act(() => hook.current.page(1));
    expect(show).toHaveBeenLastCalledWith(hook.current.selected);
    expect(hook.current.selected.value).toBe(today.addDays(7).value);
    act(() => hook.current.page(-1));
    expect(hook.current.selected.value).toBe(today.value);
    act(() => hook.current.goToThisWeek());
    expect(show).toHaveBeenLastCalledWith(today);
  });

  it('shows a refresh in progress and reloads the same week, then clears it', async () => {
    let finish!: () => void;
    const load = jest.fn().mockResolvedValueOnce(undefined).mockImplementationOnce(() => new Promise<void>((resolve) => (finish = resolve)));
    const { hook, weekStart } = setup({ load });
    let refreshing!: Promise<void>;
    act(() => {
      refreshing = hook.current.refresh();
    });
    expect(hook.current.isRefreshing).toBe(true);
    await act(async () => {
      finish();
      await refreshing;
    });
    expect(hook.current.isRefreshing).toBe(false);
    expect(load).toHaveBeenLastCalledWith(weekStart);
  });

  it('retries the week after a failure', () => {
    const { hook, load, weekStart } = setup();
    load.mockClear();
    act(() => hook.current.retry());
    expect(load).toHaveBeenCalledWith(weekStart);
  });
});
