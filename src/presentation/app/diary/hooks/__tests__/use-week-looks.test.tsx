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
import { DiaryDay } from '@domain/diary/day/diary-day';
import { DiaryMonth } from '@domain/diary/month/diary-month';
import { CalorieStatus } from '@domain/diary/nutrition/calorie-status';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { foodLogEntryOf } from '@domain/diary/__fixtures__/food-log-entry-of';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useWeekLooks } from '@presentation/app/diary/hooks/use-week-looks';

const goals = NutritionGoals.defaults();
const monday = CalendarDate.of(2026, 10, 12);
const month = (summaries: { date: CalendarDate; calories: number; entryCount: number }[]) =>
  DiaryMonth.of({ month: CalendarMonth.of(monday), goals, days: summaries.map((s) => ({ date: s.date, nutrients: nutrientsOf({ calories: s.calories }), entryCount: s.entryCount })) });

const setup = (days: Record<string, DiaryDay>, months: Record<string, DiaryMonth>, selected = monday.addDays(2)) => {
  const diaryStore = createStore(() => ({ days, months, loadMonth: jest.fn(async () => undefined) }));
  return renderHookIn(() => useWeekLooks(selected), { diaryStore } as unknown as Partial<ApplicationStores>);
};

describe('useWeekLooks', () => {
  it('reads a loaded day from the day itself, which is more current than the month', () => {
    const entry = foodLogEntryOf({ calories: 2000 } as never);
    const day = DiaryDay.of({ date: monday, entries: [entry], goals, waterGlasses: 0 } as never);
    const look = setup({ [monday.value]: day }, {}).current(monday);
    expect(look.calories).toBe(day.totals().calories);
    expect(look.status).toBe(day.calorieStatus);
  });

  it('falls back to the month summary for a day that is not loaded', () => {
    const tuesday = monday.addDays(1);
    const loaded = month([{ date: tuesday, calories: 1000, entryCount: 2 }]);
    const look = setup({}, { [loaded.month.value]: loaded }).current(tuesday);
    expect(look.calories).toBe(1000);
    expect(look.status).toBe(goals.calorieStatus(1000, true));
  });

  it('shows no calories and no status for a day neither source knows', () => {
    const look = setup({}, {}).current(monday.addDays(3));
    expect(look).toEqual({ calories: 0, status: CalorieStatus.None });
  });

  it('shows no calories for a day in a loaded month that has no entry', () => {
    const loaded = month([]);
    const look = setup({}, { [loaded.month.value]: loaded }).current(monday.addDays(3));
    expect(look.calories).toBe(0);
  });

  it('reads the second month for a week that spans two months', () => {
    const lateOctober = CalendarDate.of(2026, 10, 26);
    const november = CalendarDate.of(2026, 11, 1);
    const nov = DiaryMonth.of({ month: CalendarMonth.of(november), goals, days: [{ date: november, nutrients: nutrientsOf({ calories: 700 }), entryCount: 1 }] });
    const look = setup({}, { [nov.month.value]: nov }, lateOctober).current(november);
    expect(look.calories).toBe(700);
  });
});
