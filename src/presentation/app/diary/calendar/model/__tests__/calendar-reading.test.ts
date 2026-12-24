import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { CalendarMonth } from '@domain/diary/calendar/calendar-month';
import { DiaryMonth } from '@domain/diary/month/diary-month';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { calendarReading } from '@presentation/app/diary/calendar/model/calendar-reading';

const goals = NutritionGoals.defaults();
const month = CalendarMonth.of(CalendarDate.of(2026, 10, 14));
const today = CalendarDate.of(2026, 10, 14);
const selected = CalendarDate.of(2026, 10, 12);
const summary = (day: number, calories: number, entryCount = 1) => ({ date: CalendarDate.of(2026, 10, day), nutrients: nutrientsOf({ calories }), entryCount });
const monthOf = (days: ReturnType<typeof summary>[]) => DiaryMonth.of({ month, goals, days });

describe('calendarReading', () => {
  it('names the screen, today, the selected day and the month in the reader\'s language', () => {
    const reading = calendarReading(month, undefined, selected, today, 'en');
    expect(reading).toContain('screen=diaryCalendar');
    expect(reading).toContain('today=2026-10-14');
    expect(reading).toContain('selected=2026-10-12');
    expect(reading).toContain('month=2026-10 (October 2026)');
  });

  it('says the month is loading before it has arrived, with no stats', () => {
    const reading = calendarReading(month, undefined, selected, today, 'en');
    expect(reading).toContain('month: loading');
    expect(reading).not.toContain('stats:');
  });

  it('says no day was logged for an empty month and shows no average yet', () => {
    const reading = calendarReading(month, monthOf([]), selected, today, 'en');
    expect(reading).toContain('logged days: none');
    expect(reading).toContain('daily average none yet');
    expect(reading).toContain('days on target 0/0');
  });

  it('lists each logged day with rounded kcal and its status, skipping days with only water', () => {
    const reading = calendarReading(month, monthOf([summary(12, 1999.6), summary(13, 0, 0), summary(14, 2100)]), selected, today, 'en');
    expect(reading).toContain('2026-10-12 2000 kcal');
    expect(reading).toContain('2026-10-14 2100 kcal');
    expect(reading).not.toContain('2026-10-13');
  });

  it('reports the average over past logged days, how many hit the target and the streak', () => {
    const reading = calendarReading(month, monthOf([summary(11, 2000), summary(12, 1000), summary(13, 2000)]), selected, today, 'en');
    expect(reading).toContain('daily average 1667 kcal');
    expect(reading).toContain('days on target 2/3');
    expect(reading).toContain('streak 3 days');
  });
});
