/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) => {
    const { useEffect } = jest.requireActual<typeof import('react')>('react');
    useEffect(callback, [callback]);
  },
}));

import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { CalendarMonth } from '@domain/diary/calendar/calendar-month';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useDiaryMonth } from '@presentation/app/diary/shared/hooks/use-diary-month';

const october = CalendarMonth.of(CalendarDate.of(2026, 10, 14));

const setup = (months: Record<string, unknown> = {}) => {
  const loadMonth = jest.fn(async () => undefined);
  const diaryStore = createStore(() => ({ months, loadMonth }));
  const hook = renderHookIn(() => useDiaryMonth(october), { diaryStore } as unknown as Partial<ApplicationStores>);
  return { hook, loadMonth };
};

describe('useDiaryMonth', () => {
  it('asks the store to load the month when the screen is focused', () => {
    const { loadMonth } = setup();
    expect(loadMonth).toHaveBeenCalledTimes(1);
    expect((loadMonth.mock.calls[0] as unknown as [CalendarMonth])[0].value).toBe(october.value);
  });

  it('is undefined until the month has been loaded', () => {
    expect(setup().hook.current).toBeUndefined();
  });

  it('returns the month the store already holds', () => {
    const cached = { month: october };
    expect(setup({ [october.value]: cached }).hook.current).toBe(cached);
  });
});
