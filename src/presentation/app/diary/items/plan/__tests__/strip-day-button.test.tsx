/** One day of the phone week strip: how it names itself, and how selected and today differ from an ordinary day. */
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { StripDayButton } from '@presentation/app/diary/items/plan/strip-day-button';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { callProp } from '@presentation/base/test-support/node-props';
import { renderComponent, resolvePressStyles } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const DAY = CalendarDate.of(2026, 10, 14);

const mount = (over: { selected?: boolean; isToday?: boolean; mealCount?: number; kcal?: number } = {}) => {
  const onPress = jest.fn();
  const view = renderComponent(<StripDayButton date={DAY} selected={over.selected ?? false} isToday={over.isToday ?? false} mealCount={over.mealCount ?? 2} kcal={over.kcal ?? 1200} goal={2000} onPress={onPress} />);
  return { onPress, ...view, tab: view.root.find((n) => n.props['accessibilityRole'] === 'tab' && typeof n.props['onPress'] === 'function') };
};

const styleOf = (tab: ReturnType<typeof mount>['tab']) => flatStyle((tab.props['style'] as (s: { pressed: boolean }) => unknown)({ pressed: false }));

describe('StripDayButton', () => {
  it('names the day with its meal count and calories, and selects on press', () => {
    const { tab, onPress } = mount();

    expect(String(tab.props['accessibilityLabel'])).toContain('2');
    expect(String(tab.props['accessibilityLabel'])).toContain('1,200');
    callProp(tab, 'onPress');
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('adds Today to the name of today only', () => {
    expect(String(mount({ isToday: true }).tab.props['accessibilityLabel'])).toContain(t().mealPlan.today);
    expect(String(mount().tab.props['accessibilityLabel'])).not.toContain(t().mealPlan.today);
  });

  it('reports the selected state', () => {
    expect(mount({ selected: true }).tab.props['accessibilityState']).toEqual({ selected: true });
    expect(mount().tab.props['accessibilityState']).toEqual({ selected: false });
  });

  it('fills the selected day, outlines today, and leaves an ordinary day plain', () => {
    const selected = styleOf(mount({ selected: true }).tab);
    const today = styleOf(mount({ isToday: true }).tab);
    const plain = styleOf(mount().tab);

    expect(selected.backgroundColor).not.toBe(plain.backgroundColor);
    expect(today.borderWidth).toBeGreaterThan(0);
    expect(plain.borderWidth).toBeUndefined();
  });

  it('does not outline today once it is the selected day', () => {
    expect(styleOf(mount({ selected: true, isToday: true }).tab).borderWidth).toBeUndefined();
  });

  it('dims while pressed', () => {
    const { root } = mount();

    expect(resolvePressStyles(root, { pressed: true }).map((style) => flatStyle(style).opacity)).toContain(opacities.pressedSubtle);
  });
});
