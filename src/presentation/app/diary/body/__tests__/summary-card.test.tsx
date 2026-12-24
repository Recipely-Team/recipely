/** The day at a glance: what is left, the status strip once on target or over, and the macros placement per layout. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);

import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { DiaryDay } from '@domain/diary/day/diary-day';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { foodLogEntryOf } from '@domain/diary/__fixtures__/food-log-entry-of';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { SummaryCard } from '@presentation/app/diary/body/summary-card';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const dayEating = (kcal: number): DiaryDay =>
  DiaryDay.of({
    date: CalendarDate.of(2026, 9, 30),
    goals: NutritionGoals.defaults(),
    waterGlasses: 0,
    entries: kcal === 0 ? [] : [foodLogEntryOf({ nutrients: nutrientsOf({ calories: kcal, protein: 50, carbs: 100, fat: 30 }) })],
  });

const lines = (day: DiaryDay, wide: boolean): string[] => textContent(renderComponent(<SummaryCard day={day} wide={wide} />).root);

describe('SummaryCard', () => {
  it('shows what is left and no strip while under the goal', () => {
    const text = lines(dayEating(600), false);

    expect(text).toContain('1,400');
    expect(text).toContain(t().diary.kcalLeft);
    expect(text).not.toContain(t().diary.withinGoal);
  });

  it('says the day is within the goal once it lands on target', () => {
    const text = lines(dayEating(2000), false);

    expect(text).toContain(t().diary.withinGoal);
    expect(text).toContain(t().diary.kcalLeft);
  });

  it('shows the overshoot with a plus and says by how much once over', () => {
    const text = lines(dayEating(2300), false);

    expect(text).toContain('+300');
    expect(text).toContain(t().diary.kcalOver);
    expect(text).toContain(t().diary.overGoal.replace('{n}', '300'));
  });

  it('draws the overshoot figures on the wide layout, where the macros sit beside the ring', () => {
    const wide = lines(dayEating(2300), true);

    expect(wide).toContain('+300');
    expect(wide).toContain(t().diary.overGoal.replace('{n}', '300'));
  });

  it('shows the whole goal left on an empty day, with no strip', () => {
    const text = lines(dayEating(0), true);

    expect(text).toContain('2,000');
    expect(text).not.toContain(t().diary.withinGoal);
  });
});
