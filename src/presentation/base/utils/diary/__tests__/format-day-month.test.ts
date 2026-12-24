import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { formatDayMonth } from '@presentation/base/utils/diary/format-day-month';

describe('formatDayMonth', () => {
  it('writes the day and the full month name in the reader\'s language', () => {
    const date = CalendarDate.of(2026, 10, 5);
    expect(formatDayMonth(date, 'en')).toBe('October 5');
    expect(formatDayMonth(date, 'tr')).toBe('5 Ekim');
  });
});
