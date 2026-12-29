/** A planned meal's options: what is offered depends on whether it has been eaten and whether its day has come. */
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { mealPlanEntryOf } from '@domain/meal-plan/__fixtures__/meal-plan-entry-of';
import type { MealPlanEntryEntity } from '@domain/meal-plan/meal-plan-entry-entity';
import { MealActionsSheet } from '@presentation/app/diary/sheets/plan/meal-actions-sheet';
import { PlanActionRow } from '@presentation/app/diary/items/plan/plan-action-row';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const MONDAY = CalendarDate.of(2026, 10, 12);

const mount = (entry: MealPlanEntryEntity | null, today = MONDAY): { root: ReturnType<typeof renderComponent>['root']; fns: Record<string, jest.Mock> } => {
  const fns = { onClose: jest.fn(), onStep: jest.fn(), onToggleEaten: jest.fn(), onMove: jest.fn(), onOpen: jest.fn(), onRemove: jest.fn() };
  const { root } = renderComponent(<MealActionsSheet entry={entry} today={today} {...fns} />);
  return { root, fns };
};

describe('MealActionsSheet', () => {
  it('shows nothing without a meal', () => {
    const { root } = mount(null);

    expect(textContent(root)).not.toContain(t().mealPlan.moveToAnotherDay);
  });

  it('describes the meal with its slot, day and calories for the servings', () => {
    const { root } = mount(mealPlanEntryOf({ recipeName: 'Mercimek çorbası' }));

    expect(textContent(root)).toContain('Mercimek çorbası');
    expect(textContent(root).some((text) => text.includes(t().mealPlan.kcal))).toBe(true);
  });

  it('leaves the calories out of the description when the recipe has none', () => {
    const { root } = mount(mealPlanEntryOf({ caloriesPerServing: null }));

    expect(textContent(root).some((text) => text.includes(t().mealPlan.kcal))).toBe(false);
  });

  it.each([
    ['Mark as eaten', () => t().mealPlan.markEaten, 'onToggleEaten'],
    ['Move to another day', () => t().mealPlan.moveToAnotherDay, 'onMove'],
    ['Open recipe', () => t().mealPlan.openRecipe, 'onOpen'],
    ['Remove', () => t().mealPlan.remove, 'onRemove'],
  ])('%s closes the sheet first and then acts on this meal', (_name, label, handler) => {
    const entry = mealPlanEntryOf();
    const { root, fns } = mount(entry);

    pressByText(root, label());

    expect(fns['onClose']).toHaveBeenCalledTimes(1);
    expect(fns[handler as string]).toHaveBeenCalledWith(entry);
  });

  it('steps the servings of a meal not yet eaten', () => {
    const entry = mealPlanEntryOf();
    const { root, fns } = mount(entry);

    pressByLabel(root, t().mealPlan.increaseServings);
    pressByLabel(root, t().mealPlan.decreaseServings);

    expect(fns['onStep']?.mock.calls).toEqual([[entry, 1], [entry, -1]]);
  });

  it('offers Mark as not eaten for an eaten meal and no servings stepper', () => {
    const { root } = mount(mealPlanEntryOf({ eaten: true }));

    expect(textContent(root)).toContain(t().mealPlan.markNotEaten);
    expect(textContent(root)).not.toContain(t().mealPlan.markEaten);
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().mealPlan.increaseServings)).toHaveLength(0);
  });

  it('cannot mark a future meal as eaten and says why', () => {
    const { root, fns } = mount(mealPlanEntryOf({ date: '2026-10-14' }));

    expect(textContent(root)).toContain(t().mealPlan.markOnTheDay);
    const row = root.find((n) => n.props['accessibilityHint'] === t().mealPlan.markOnTheDay && typeof n.props['onPress'] === 'function');
    expect(row.props['accessibilityState']).toEqual({ disabled: true });
    expect(fns['onToggleEaten']).not.toHaveBeenCalled();
  });
});

describe('PlanActionRow', () => {
  it('dims while pressed and greys out when disabled, with the hint beneath', () => {
    const live = renderComponent(<PlanActionRow icon="trash-outline" label="Remove" onPress={jest.fn()} danger />);
    const disabled = renderComponent(<PlanActionRow icon="trash-outline" label="Remove" onPress={jest.fn()} disabledHint="Not yet" />);

    const [pressed] = resolvePressStyles(live.root, { pressed: true });
    const [idle] = resolvePressStyles(live.root, {});
    const [off] = resolvePressStyles(disabled.root, { pressed: true });

    expect(flatStyle(pressed).opacity).toBe(opacities.pressedSubtle);
    expect(flatStyle(idle).opacity).toBe(opacities.full);
    expect(flatStyle(off).opacity).toBe(opacities.inactive);
    expect(textContent(disabled.root)).toContain('Not yet');
    expect(textContent(live.root)).not.toContain('Not yet');
  });
});
