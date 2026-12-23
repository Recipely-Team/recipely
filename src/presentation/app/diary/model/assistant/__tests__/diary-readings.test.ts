import { StoreStatus } from '@application/store/store-status';
import { NetworkFailure } from '@core/failure';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { DiaryDay } from '@domain/diary/day/diary-day';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { MealSlot } from '@domain/diary/meal-slot';
import { foodLogEntryOf } from '@domain/diary/__fixtures__/food-log-entry-of';
import type { DiaryDayViewType } from '@presentation/app/diary/model/diary-day-view';
import { diaryDayReading } from '@presentation/app/diary/model/assistant/diary-day-reading';
import { diaryScreenLine } from '@presentation/app/diary/model/assistant/diary-screen-line';

const today = CalendarDate.of(2026, 10, 14);
const selected = CalendarDate.of(2026, 10, 12);
const goals = NutritionGoals.defaults();
const empty = DiaryDay.empty(selected, goals);
const withFood = empty.withEntry(foodLogEntryOf({ name: 'Menemen', meal: MealSlot.Breakfast } as never));
const loaded = (day: DiaryDay): DiaryDayViewType => ({ status: StoreStatus.Loaded, day }) as unknown as DiaryDayViewType;

describe('diaryDayReading', () => {
  it('names today and the selected day and says the day is loading', () => {
    const reading = diaryDayReading({ status: StoreStatus.Loading } as DiaryDayViewType, selected, today, 'en');
    expect(reading).toContain('screen=diary');
    expect(reading).toContain('today=2026-10-14');
    expect(reading).toContain('selected=2026-10-12');
    expect(reading).toContain('day: loading');
  });

  it('says the day failed to load', () => {
    const view = { status: StoreStatus.Error, failure: new NetworkFailure() } as unknown as DiaryDayViewType;
    expect(diaryDayReading(view, selected, today, 'en')).toContain('day: failed to load');
  });

  it('reads an empty day with unknown macros and every meal as none', () => {
    const reading = diaryDayReading(loaded(empty), selected, today, 'en');
    expect(reading).toContain('kcal eaten=0 goal=2000 remaining=2000');
    expect(reading).toContain('protein unknown/120 g');
    expect(reading).toContain('water 0/8 glasses');
    expect(reading).toContain('breakfast 0 kcal: none');
    expect(reading).toContain('goals: 2000 kcal');
  });

  it('lists the entries of a logged meal numbered, with servings and kcal', () => {
    const reading = diaryDayReading(loaded(withFood), selected, today, 'en');
    expect(reading).toMatch(/breakfast \d+ kcal: 1\) Menemen, .* serving\(s\), \d+ kcal/);
  });
});

describe('diaryScreenLine', () => {
  it('names only the dates and the loading state before the day is there', () => {
    expect(diaryScreenLine({ status: StoreStatus.Loading } as DiaryDayViewType, selected, today)).toContain('day=loading');
    expect(diaryScreenLine({ status: StoreStatus.Error } as unknown as DiaryDayViewType, selected, today)).toContain('day=error');
  });

  it('summarises a loaded day: kcal against the goal, status, entries and water', () => {
    const line = diaryScreenLine(loaded(withFood), selected, today);
    expect(line).toContain('today=2026-10-14');
    expect(line).toContain('selected=2026-10-12');
    expect(line).toMatch(/kcal=\d+\/2000/);
    expect(line).toContain('entries=1');
    expect(line).toContain('water=0/8');
    expect(line).toContain('status=');
  });
});
