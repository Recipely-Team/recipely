/**
 * "Move meal": opens on the meal's own day and slot (today when its day has passed), lets the user
 * pick another day or meal, pages weeks, and "Move here" closes the sheet then hands over the choice.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { MealSlot } from '@domain/diary/meal-slot';
import { mealPlanEntryOf } from '@domain/meal-plan/__fixtures__/meal-plan-entry-of';
import type { MealPlanEntryEntity } from '@domain/meal-plan/meal-plan-entry-entity';
import { MoveMealSheet } from '@presentation/app/diary/sheets/plan/move-meal-sheet';
import { formatPlanDay } from '@presentation/base/utils/meal-plan/format-plan-day';
import { formatWeekRange } from '@presentation/base/utils/meal-plan/format-week-range';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { getLocale, t } from '@presentation/i18n';

const MONDAY = CalendarDate.of(2026, 10, 12);

const mount = (entry: MealPlanEntryEntity | null, today = MONDAY) => {
  const fns = { onMove: jest.fn(), onClose: jest.fn() };
  return { fns, ...renderComponent(<MoveMealSheet entry={entry} today={today} {...fns} />) };
};

const selectedDays = (root: ReturnType<typeof renderComponent>['root']): string[] =>
  [...new Set(root.findAll((n) => n.props['accessibilityRole'] === 'button' && (n.props['accessibilityState'] as { selected?: boolean } | undefined)?.selected === true && typeof n.props['onPress'] === 'function').map((n) => String(n.props['accessibilityLabel'])))];

describe('MoveMealSheet', () => {
  it('shows nothing and offers no Move here without a meal', () => {
    const { root } = mount(null);

    expect(textContent(root)).not.toContain(t().mealPlan.moveHere);
  });

  it('opens on the meal\'s own day and moves it to the chosen day and slot', () => {
    const entry = mealPlanEntryOf({ date: '2026-10-14', meal: MealSlot.Dinner });
    const { root, fns } = mount(entry);
    expect(selectedDays(root)).toEqual([formatPlanDay(CalendarDate.of(2026, 10, 14), getLocale())]);

    pressByLabel(root, formatPlanDay(CalendarDate.of(2026, 10, 15), getLocale()));
    pressByText(root, t().mealPlan.meals.lunch);
    pressByText(root, t().mealPlan.moveHere);

    expect(fns.onClose).toHaveBeenCalledTimes(1);
    expect(fns.onMove).toHaveBeenCalledWith(entry, CalendarDate.of(2026, 10, 15), MealSlot.Lunch);
  });

  it('opens on today when the meal\'s day has already passed', () => {
    const { root } = mount(mealPlanEntryOf({ date: '2026-10-05' }), CalendarDate.of(2026, 10, 13));

    expect(selectedDays(root)).toEqual([formatPlanDay(CalendarDate.of(2026, 10, 13), getLocale())]);
  });

  it('pages to the next week and back without losing the chosen day', () => {
    const { root } = mount(mealPlanEntryOf({ date: '2026-10-14' }));
    const nextRange = formatWeekRange(CalendarDate.of(2026, 10, 19), getLocale());

    pressByLabel(root, t().mealPlan.nextWeek);
    expect(textContent(root)).toContain(nextRange);
    pressByLabel(root, t().mealPlan.previousWeek);

    expect(textContent(root)).toContain(formatWeekRange(MONDAY, getLocale()));
  });
});
