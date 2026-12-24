/** The meal plan's week bar: the range, "This week" as a chip or a way back, paging and the week menu, on a phone and as a web card. */
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { PlanWeekBar, type PlanWeekBarProps } from '@presentation/app/diary/body/plan/plan-week-bar';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mount = (overrides: Partial<PlanWeekBarProps> = {}) => {
  const fns = { onPage: jest.fn(), onThisWeek: jest.fn(), onMenu: jest.fn() };
  const props: PlanWeekBarProps = { weekStart: CalendarDate.of(2026, 10, 12), isCurrentWeek: true, summary: null, wide: false, ...fns, ...overrides };
  return { ...renderComponent(<PlanWeekBar {...props} />), fns };
};

describe('PlanWeekBar', () => {
  it.each([[false], [true]])('pages back and forward by one week and opens the week menu (wide=%s)', (wide) => {
    const { root, fns } = mount({ wide });

    pressByLabel(root, t().mealPlan.previousWeek);
    pressByLabel(root, t().mealPlan.nextWeek);
    pressByLabel(root, t().mealPlan.weekOptions);

    expect(fns.onPage).toHaveBeenNthCalledWith(1, -1);
    expect(fns.onPage).toHaveBeenNthCalledWith(2, 1);
    expect(fns.onMenu).toHaveBeenCalledTimes(1);
  });

  it('marks the current week with a chip that does nothing when pressed', () => {
    const { root } = mount({ isCurrentWeek: true });

    expect(textContent(root)).toContain(t().mealPlan.thisWeek);
    expect(root.findAll((node) => node.props['accessibilityRole'] === 'button' && textContent(node).includes(t().mealPlan.thisWeek))).toHaveLength(0);
  });

  it('offers a way back to this week from another week, dimmed while pressed', () => {
    const { root, fns } = mount({ isCurrentWeek: false });

    pressByText(root, t().mealPlan.thisWeek);

    expect(fns.onThisWeek).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, { pressed: false })));
  });

  it('shows the week’s summary in the middle of the web card, and nothing for a phone', () => {
    const phone = mount({ summary: '16 meals', wide: false });
    const web = mount({ summary: '16 meals', wide: true });
    const bare = mount({ summary: null, wide: true });

    expect(textContent(phone.root)).not.toContain('16 meals');
    expect(textContent(web.root)).toContain('16 meals');
    expect(textContent(bare.root)).not.toContain('16 meals');
  });
});
