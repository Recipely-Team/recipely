/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) => {
    const { useEffect } = jest.requireActual<typeof import('react')>('react');
    useEffect(callback, [callback]);
  },
}));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { DiaryDay } from '@domain/diary/day/diary-day';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useFirstDay } from '@presentation/app/diary/hooks/use-first-day';

const emptyDay = DiaryDay.empty(CalendarDate.of(2026, 10, 12), NutritionGoals.defaults());
const dayWithEntries = { hasEntries: true } as unknown as DiaryDay;

const setup = (day: DiaryDay | null, options: { recent?: unknown[]; recentStatus?: string } = {}) => {
  const loadRecent = jest.fn(async () => undefined);
  const diaryStore = createStore(() => ({ recent: options.recent ?? [], loads: { recent: { status: options.recentStatus ?? StoreStatus.Loaded } }, loadRecent }));
  const hook = renderHookIn(() => useFirstDay(day), { diaryStore } as unknown as Partial<ApplicationStores>);
  return { hook, loadRecent };
};
const flush = () => act(async () => undefined);

describe('useFirstDay', () => {
  it('is false until the recent foods have been checked', () => {
    expect(setup(emptyDay).hook.current).toBe(false);
  });

  it('is true for a user who has never logged anything and has an empty day', async () => {
    const { hook, loadRecent } = setup(emptyDay);
    await flush();
    expect(loadRecent).toHaveBeenCalledTimes(1);
    expect(hook.current).toBe(true);
  });

  it('is false once the user has logged foods before', async () => {
    const { hook } = setup(emptyDay, { recent: [{}] });
    await flush();
    expect(hook.current).toBe(false);
  });

  it('is false when the recent foods failed to load, since nothing can be concluded', async () => {
    const { hook } = setup(emptyDay, { recentStatus: StoreStatus.Error });
    await flush();
    expect(hook.current).toBe(false);
  });

  it('is false while the day itself has not loaded, or already has entries', async () => {
    const notLoaded = setup(null);
    await flush();
    expect(notLoaded.hook.current).toBe(false);
    const withEntries = setup(dayWithEntries);
    await flush();
    expect(withEntries.hook.current).toBe(false);
  });
});
