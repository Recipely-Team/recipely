/**
 * One meal slot of the planned day: its name and kcal, an Add chip beside planned meals, a dashed
 * "Nothing planned" button when empty, and no way to add once the day has passed or is full.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { MealSlot } from '@domain/diary/meal-slot';
import { mealPlanEntryOf } from '@domain/meal-plan/__fixtures__/meal-plan-entry-of';
import { PlanSlotCard } from '@presentation/app/diary/body/plan/plan-slot-card';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const addLabel = (): string => t().mealPlan.addTo.replace('{slot}', t().mealPlan.meals.dinner);

const mount = (over: { entries?: ReturnType<typeof mealPlanEntryOf>[]; canAdd?: boolean; kcal?: number } = {}) => {
  const fns = { onAdd: jest.fn(), onOpen: jest.fn(), onStep: jest.fn(), onOptions: jest.fn() };
  const view = renderComponent(<PlanSlotCard meal={MealSlot.Dinner} entries={over.entries ?? []} kcal={over.kcal ?? 0} canAdd={over.canAdd ?? true} {...fns} />);
  return { fns, ...view };
};

describe('PlanSlotCard', () => {
  describe('when nothing is planned', () => {
    it('invites to add, and adds from the dashed button', () => {
      const { root, fns } = mount();

      expect(textContent(root)).toEqual(expect.arrayContaining([t().mealPlan.meals.dinner, t().mealPlan.nothingPlanned, `+ ${t().mealPlan.add}`]));
      pressByLabel(root, addLabel());

      expect(fns.onAdd).toHaveBeenCalledTimes(1);
    });

    it('shows no kcal figure for an empty slot', () => {
      const { root } = mount({ kcal: 0 });

      expect(textContent(root).some((line) => line.endsWith(t().mealPlan.kcal))).toBe(false);
    });

    it('is disabled and dimmed, without the + Add hint, on a day that cannot take more', () => {
      const { root } = mount({ canAdd: false });
      const button = root.find((n) => n.props['accessibilityLabel'] === addLabel() && typeof n.props['onPress'] === 'function');

      expect(button.props['disabled']).toBe(true);
      expect(flatStyle((button.props['style'] as (s: { pressed: boolean }) => unknown)({ pressed: false })).opacity).toBe(opacities.inactive);
      expect(textContent(root)).not.toContain(`+ ${t().mealPlan.add}`);
    });

    it('dims the dashed button while pressed', () => {
      const { root } = mount();

      expect(resolvePressStyles(root, { pressed: true }).map((style) => flatStyle(style).opacity)).toContain(opacities.pressedSubtle);
    });
  });

  describe('with planned meals', () => {
    const entries = [mealPlanEntryOf({ id: 'a', recipeName: 'Mercimek çorbası' }), mealPlanEntryOf({ id: 'b', recipeName: 'Pilav' })];

    it('lists each meal under the slot name with the slot kcal', () => {
      const { root } = mount({ entries, kcal: 1600 });
      const lines = textContent(root);

      expect(lines).toEqual(expect.arrayContaining(['Mercimek çorbası', 'Pilav', `1,600 ${t().mealPlan.kcal}`]));
      expect(lines).not.toContain(t().mealPlan.nothingPlanned);
    });

    it('adds from the chip beside the slot name', () => {
      const { root, fns } = mount({ entries, kcal: 1600 });

      pressByLabel(root, addLabel());

      expect(fns.onAdd).toHaveBeenCalledTimes(1);
    });

    it('offers no Add chip once the day cannot take more meals', () => {
      const { root } = mount({ entries, kcal: 1600, canAdd: false });

      expect(root.findAll((n) => n.props['accessibilityLabel'] === addLabel())).toHaveLength(0);
    });

    it('opens a meal and its options with the meal that was tapped', () => {
      const { root, fns } = mount({ entries, kcal: 1600 });

      pressByLabel(root, 'Pilav');
      pressByLabel(root, t().mealPlan.mealOptionsFor.replace('{name}', 'Pilav'));

      expect(fns.onOpen).toHaveBeenCalledWith(entries[1]);
      expect(fns.onOptions).toHaveBeenCalledWith(entries[1]);
    });

    it('steps the servings of the meal it belongs to', () => {
      const { root, fns } = mount({ entries, kcal: 1600 });

      pressByLabel(root, t().mealPlan.increaseServings, 1);

      expect(fns.onStep).toHaveBeenCalledWith(entries[1], 1);
    });

    it('dims the Add chip while pressed', () => {
      const { root } = mount({ entries, kcal: 1600 });

      expect(resolvePressStyles(root, { pressed: true }).map((style) => flatStyle(style).opacity)).toContain(opacities.pressedSubtle);
    });
  });
});
