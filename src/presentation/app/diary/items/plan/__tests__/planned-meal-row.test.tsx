/**
 * The phone planned-meal row: open, options, servings stepper while planned,
 * and the locked "Eaten" presentation once the meal is logged.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { flatStyle } from '@presentation/base/test-support/flat-style';
import { isHostNode } from '@presentation/base/test-support/node-props';
import { mealPlanEntryOf } from '@domain/meal-plan/__fixtures__/meal-plan-entry-of';
import { PlannedMealRow } from '@presentation/app/diary/items/plan/planned-meal-row';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

describe('PlannedMealRow', () => {
  const mount = (entry = mealPlanEntryOf(), first = false) => {
    const fns = { onOpen: jest.fn(), onStep: jest.fn(), onOptions: jest.fn() };
    return { fns, ...renderComponent(<PlannedMealRow entry={entry} first={first} {...fns} />) };
  };

  it('opens the recipe and its options menu', () => {
    const { root, fns } = mount();

    pressByLabel(root, 'Mercimek çorbası');
    pressByLabel(root, t().mealPlan.mealOptionsFor.replace('{name}', 'Mercimek çorbası'));

    expect(fns.onOpen).toHaveBeenCalledTimes(1);
    expect(fns.onOptions).toHaveBeenCalledTimes(1);
  });

  it('shows the calories for the planned servings and no Eaten tag', () => {
    const { root } = mount();

    expect(textContent(root).join(' ')).toContain('800');
    expect(textContent(root)).not.toContain(t().mealPlan.eaten);
  });

  it('shows a dash instead of calories when the recipe has none', () => {
    const { root } = mount(mealPlanEntryOf({ caloriesPerServing: null }));

    expect(textContent(root).join(' ')).toContain('—');
  });

  it('shows the Eaten tag and no servings buttons once the meal is eaten', () => {
    const planned = mount();
    const eaten = mount(mealPlanEntryOf({ eaten: true }));
    const stepButtons = (root: ReturnType<typeof renderComponent>['root']) => root.findAll((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['onPress'] === 'function').length;

    expect(textContent(eaten.root)).toContain(t().mealPlan.eaten);
    expect(stepButtons(eaten.root)).toBeLessThan(stepButtons(planned.root));
  });

  it('draws a divider above a row unless it is the first of its slot', () => {
    const first = mount(mealPlanEntryOf(), true);
    const later = mount(mealPlanEntryOf(), false);
    const dividers = (root: ReturnType<typeof renderComponent>['root']) => root.findAll((n) => flatStyle(n.props['style']).borderTopWidth !== undefined);

    expect(dividers(first.root)).toHaveLength(0);
    expect(dividers(later.root).some((n) => isHostNode(n))).toBe(true);
  });

  it('dims the options button while pressed', () => {
    const { root } = mount();

    expect(resolvePressStyles(root, { pressed: true }).length).toBeGreaterThan(0);
  });
});
