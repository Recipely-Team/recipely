/** One open meal in the Plan my week proposal: the recipe with its time and calories, Swap between the pick and its alternative, or a dashed "no recipe fits" row. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { MealSlot } from '@domain/diary/meal-slot';
import type { PlannedRecipe } from '@domain/meal-plan/planned-recipe';
import type { ProposalRow } from '@presentation/app/diary/model/plan/proposal-row';
import { PlanProposalRow } from '@presentation/app/diary/items/plan/plan-proposal-row';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const recipe = (over: Partial<PlannedRecipe> = {}): PlannedRecipe => ({ id: 'r1', name: 'Mercimek çorbası', imageUrl: null, caloriesPerServing: 220, servings: 4, totalTimeMinutes: 35, ...over });
const rowOf = (over: Partial<ProposalRow> = {}): ProposalRow => ({ key: 'k1', date: CalendarDate.of(2026, 10, 12), meal: MealSlot.Dinner, shown: recipe(), other: null, swapped: false, ...over });
const mount = (row: ProposalRow) => {
  const onSwap = jest.fn();
  return { onSwap, ...renderComponent(<PlanProposalRow row={row} onSwap={onSwap} />) };
};

describe('PlanProposalRow', () => {
  it('says no saved recipe fits when there is nothing to show', () => {
    const { root } = mount(rowOf({ shown: null }));

    expect(textContent(root)).toContain(t().mealPlan.planWeek.none);
  });

  it('shows the recipe with its time and calories', () => {
    const { root } = mount(rowOf());
    const lines = textContent(root);

    expect(lines).toContain('Mercimek çorbası');
    expect(lines.some((line) => line.includes(`35 ${t().recipes.minutes}`))).toBe(true);
  });

  it('leaves the time out when the recipe has none', () => {
    const { root } = mount(rowOf({ shown: recipe({ totalTimeMinutes: null }) }));

    expect(textContent(root).some((line) => line.includes(t().recipes.minutes))).toBe(false);
  });

  it('offers no Swap when there is no alternative', () => {
    const { root } = mount(rowOf({ other: null }));

    expect(textContent(root)).not.toContain(t().mealPlan.planWeek.swap);
  });

  it('swaps to the alternative, named for a screen reader, and shows when it is swapped', () => {
    const other = recipe({ id: 'r2', name: 'Domates çorbası' });
    const open = mount(rowOf({ other }));
    const swapped = mount(rowOf({ other, swapped: true }));
    const label = t().mealPlan.planWeek.swapA11y.replace('{name}', 'Domates çorbası');

    pressByLabel(open.root, label);

    expect(open.onSwap).toHaveBeenCalledWith('k1');
    expect(open.root.find((n) => n.props['accessibilityLabel'] === label && typeof n.props['onPress'] === 'function').props['accessibilityState']).toEqual({ selected: false });
    expect(swapped.root.find((n) => n.props['accessibilityLabel'] === label && typeof n.props['onPress'] === 'function').props['accessibilityState']).toEqual({ selected: true });
  });
});
