/** The four macro bars: P/C/F turn to the over tone past their goal, fiber never does, and the layout stacks or grids. */
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { DiaryDay } from '@domain/diary/day/diary-day';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { foodLogEntryOf } from '@domain/diary/__fixtures__/food-log-entry-of';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { MacroBars } from '@presentation/app/diary/items/macro-bars';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const goals = NutritionGoals.defaults();
const dayOf = (macros: { protein: number | null; fiber: number | null }): DiaryDay =>
  DiaryDay.of({
    date: CalendarDate.of(2026, 9, 30),
    goals,
    waterGlasses: 0,
    entries: [foodLogEntryOf({ nutrients: nutrientsOf({ calories: 500, protein: macros.protein, carbs: 10, fat: 10, fiber: macros.fiber }) })],
  });

/** The fill colour of the bar labelled `label`: the first child of its track. */
const fillOf = (root: ReturnType<typeof renderComponent>['root'], label: string): unknown => {
  const bar = root.findAll((n) => n.props['accessible'] === true && textContent(n)[0] === label).at(-1);
  if (bar === undefined) throw new Error(`no bar labelled ${label}`);
  const fills = bar.findAll((n) => typeof flatStyle(n.props['style']).width === 'string' && String(flatStyle(n.props['style']).width).endsWith('%'));
  return flatStyle(fills[0]?.props['style']).backgroundColor;
};

describe('MacroBars', () => {
  it('draws protein in the over tone once it passes its goal, and in the normal tone below it', () => {
    const under = renderComponent(<MacroBars day={dayOf({ protein: 10, fiber: 5 })} stacked />);
    const over = renderComponent(<MacroBars day={dayOf({ protein: goals.protein + 40, fiber: 5 })} stacked />);

    expect(fillOf(over.root, t().nutrition.protein)).not.toBe(fillOf(under.root, t().nutrition.protein));
    expect(fillOf(over.root, t().nutrition.carbs)).toBe(fillOf(under.root, t().nutrition.carbs));
  });

  it('never flags fiber, however much there is', () => {
    const little = renderComponent(<MacroBars day={dayOf({ protein: 10, fiber: 1 })} stacked />);
    const lots = renderComponent(<MacroBars day={dayOf({ protein: 10, fiber: goals.fiber + 50 })} stacked />);

    expect(fillOf(lots.root, t().nutrition.fiber)).toBe(fillOf(little.root, t().nutrition.fiber));
  });

  it('shows all four macros stacked or in a grid', () => {
    const day = dayOf({ protein: 10, fiber: 5 });
    const labels = [t().nutrition.protein, t().nutrition.carbs, t().nutrition.fat, t().nutrition.fiber];

    for (const stacked of [true, false]) {
      expect(textContent(renderComponent(<MacroBars day={day} stacked={stacked} />).root)).toEqual(expect.arrayContaining(labels));
    }
  });

  it('shows a dash for a macro nothing logged reported', () => {
    const { root } = renderComponent(<MacroBars day={dayOf({ protein: null, fiber: null })} stacked />);

    expect(textContent(root)).toContain('—');
  });
});
