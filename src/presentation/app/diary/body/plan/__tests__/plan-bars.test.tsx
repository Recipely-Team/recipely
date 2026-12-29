/** The two plan call-to-action bars: "Plan my week" and "Add week to shopping list", each in its phone and wide form. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { PlanMyWeekButton } from '@presentation/app/diary/body/plan/plan-my-week-button';
import { PlanShopBar } from '@presentation/app/diary/body/plan/plan-shop-bar';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

describe('PlanMyWeekButton', () => {
  it.each([[false], [true]])('opens Plan my week (wide: %s)', (wide) => {
    const onPress = jest.fn();
    const { root } = renderComponent(<PlanMyWeekButton wide={wide} onPress={onPress} />);

    pressByLabel(root, t().mealPlan.planWeek.title);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('looks different as a full-width phone chip than as a wide ghost button', () => {
    const styleOf = (wide: boolean) => {
      const { root } = renderComponent(<PlanMyWeekButton wide={wide} onPress={jest.fn()} />);
      return flatStyle((root.find((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['style'] === 'function').props['style'] as (s: { pressed: boolean }) => unknown)({ pressed: false }));
    };

    expect(styleOf(true).backgroundColor).not.toBe(styleOf(false).backgroundColor);
  });

  it('dims while pressed', () => {
    const { root } = renderComponent(<PlanMyWeekButton wide={false} onPress={jest.fn()} />);

    expect(resolvePressStyles(root, { pressed: true }).map((style) => flatStyle(style).opacity)).toContain(opacities.pressedLight);
  });
});

describe('PlanShopBar', () => {
  it('on a phone is just the button, with no summary', () => {
    const onPress = jest.fn();
    const { root } = renderComponent(<PlanShopBar wide={false} summary="12 items" onPress={onPress} />);

    pressByText(root, t().mealPlan.shopCta);

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(textContent(root)).not.toContain('12 items');
  });

  it('on a wide window shows the week summary beside the button', () => {
    const onPress = jest.fn();
    const { root } = renderComponent(<PlanShopBar wide summary="12 items" onPress={onPress} />);

    expect(textContent(root)).toContain('12 items');
    pressByText(root, t().mealPlan.shopCta);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('on a wide window without a summary still offers the button', () => {
    const { root } = renderComponent(<PlanShopBar wide summary={null} onPress={jest.fn()} />);

    expect(textContent(root)).toEqual([t().mealPlan.shopCta]);
  });
});
