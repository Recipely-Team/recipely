/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(callback, [callback]),
}));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));
jest.mock('@presentation/base/errors/use-report-failure', () => ({ useReportFailure: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { DiaryDay } from '@domain/diary/day/diary-day';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import type { ApplicationStores } from '@application/di/application-stores';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useDiaryDay } from '@presentation/app/diary/hooks/use-diary-day';
import { pinClock } from '@core/__fixtures__/pin-clock';

const NOW = new Date(2026, 5, 15, 12);

beforeEach(() => {
  pinClock(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});


const mount = (selected: CalendarDate) => {
  const actions = {
    loadDay: jest.fn(async (_date?: CalendarDate) => undefined),
    loadMonth: jest.fn(async (_month: unknown) => undefined),
    selectDate: jest.fn(async (_date: CalendarDate) => undefined),
    setWater: jest.fn(async (_date: CalendarDate, _glasses: number) => ok(undefined) as unknown),
    clearError: jest.fn(),
  };
  const diaryStore = createStore(() => ({
    selectedDate: selected,
    days: { [selected.value]: DiaryDay.empty(selected, NutritionGoals.defaults()) },
    loads: { day: { status: 'idle' } },
    ...actions,
  }));
  const hook = renderHookIn(useDiaryDay, { diaryStore } as unknown as Partial<ApplicationStores>);
  return { hook, ...actions };
};

describe('useDiaryDay controls', () => {
  beforeEach(() => jest.clearAllMocks());

  it('selects the day the user tapped', () => {
    const today = CalendarDate.of(2026, 6, 15);
    const { hook, selectDate } = mount(today);

    hook.current.select(today.addDays(-2));

    expect(selectDate).toHaveBeenCalledWith(today.addDays(-2));
  });

  describe('paging by a week', () => {
    it('goes a week back', () => {
      const today = CalendarDate.of(2026, 6, 15);
      const { hook, selectDate } = mount(today);

      hook.current.page(-1);

      expect(selectDate).toHaveBeenLastCalledWith(today.addDays(-7));
    });

    it('goes a week forward from an earlier day', () => {
      const earlier = CalendarDate.of(2026, 6, 15).addDays(-20);
      const { hook, selectDate } = mount(earlier);

      hook.current.page(1);

      expect(selectDate).toHaveBeenLastCalledWith(earlier.addDays(7));
    });

    it('stops at today instead of paging into the future', () => {
      const nearToday = CalendarDate.of(2026, 6, 15).addDays(-3);
      const { hook, selectDate } = mount(nearToday);

      hook.current.page(1);

      expect(selectDate).toHaveBeenLastCalledWith(CalendarDate.of(2026, 6, 15));
    });
  });

  it('reloads the day and its month on a pull, and the spinner stops', async () => {
    const today = CalendarDate.of(2026, 6, 15);
    const { hook, loadDay, loadMonth } = mount(today);

    await act(async () => hook.current.refresh());

    expect(loadDay).toHaveBeenCalledWith(today);
    expect(loadMonth).toHaveBeenCalledTimes(1);
    expect(hook.current.isRefreshing).toBe(false);
  });

  it('retries loading the day', () => {
    const { hook, loadDay } = mount(CalendarDate.of(2026, 6, 15));
    loadDay.mockClear();

    hook.current.retry();

    expect(loadDay).toHaveBeenCalledTimes(1);
  });

  describe('water', () => {
    it('sets the glasses for the selected day, quietly when it worked', async () => {
      const today = CalendarDate.of(2026, 6, 15);
      const { hook, setWater } = mount(today);

      await act(async () => hook.current.setWater(5));

      expect(setWater).toHaveBeenCalledWith(today, 5);
      expect(showErrorToast).not.toHaveBeenCalled();
    });

    it('tells the user when the glasses were not saved', async () => {
      const failure = new NetworkFailure('offline');
      const { hook, setWater } = mount(CalendarDate.of(2026, 6, 15));
      setWater.mockResolvedValue(fail(failure));

      await act(async () => hook.current.setWater(5));

      expect(showErrorToast).toHaveBeenCalledWith(failure);
    });
  });
});
