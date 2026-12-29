import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { CalendarMonth } from '@domain/diary/calendar/calendar-month';
import { formatMonthYear } from '@presentation/app/diary/shared/model/format-month-year';
import { formatWeekdayShort } from '@presentation/app/diary/shared/model/format-weekday-short';

describe('formatMonthYear', () => {
  it('names the month and year in the reader\'s language', () => {
    const month = CalendarMonth.of(CalendarDate.of(2026, 10, 14));
    expect(formatMonthYear(month, 'en')).toBe('October 2026');
    expect(formatMonthYear(month, 'tr')).toBe('Ekim 2026');
  });
});

describe('formatWeekdayShort', () => {
  it('gives a short weekday name for the date in the reader\'s language', () => {
    const date = CalendarDate.of(2026, 10, 12);
    expect(formatWeekdayShort(date, 'en')).toBe('Mon');
    expect(formatWeekdayShort(date, 'tr')).toBe('Pzt');
  });
});
