/** One logged food: how its portion reads for a recipe, a quick add and a product, the macro line, and opening it. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);

import { foodLogEntryOf } from '@domain/diary/__fixtures__/food-log-entry-of';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { FoodSource } from '@domain/diary/foods/food-source';
import { MealEntryRow } from '@presentation/app/diary/items/meal-entry-row';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mount = (entry = foodLogEntryOf()) => {
  const onPress = jest.fn();
  return { onPress, entry, ...renderComponent(<MealEntryRow entry={entry} onPress={onPress} />) };
};

describe('MealEntryRow', () => {
  it('reads a recipe entry as servings and Recipe, with its macros and kcal', () => {
    const { root } = mount();
    const lines = textContent(root);

    expect(lines).toContain('Menemen');
    expect(lines.some((line) => line.endsWith(t().diary.sourceRecipe))).toBe(true);
    expect(lines).toContain('300');
    expect(lines.some((line) => line.includes(t().diary.macroProteinShort))).toBe(true);
  });

  it('reads a quick add as servings and Quick add', () => {
    const { root } = mount(foodLogEntryOf({ name: 'Kahve', recipeId: null, product: null, nutrients: nutrientsOf({ calories: 5 }) }));

    expect(textContent(root).some((line) => line.endsWith(t().diary.sourceQuickAdd))).toBe(true);
  });

  it('leaves the macro line out when the entry has no macros', () => {
    const { root } = mount(foodLogEntryOf({ nutrients: nutrientsOf({ calories: 120 }) }));

    expect(textContent(root).some((line) => line.includes(t().diary.macroProteinShort))).toBe(false);
  });

  it.each([FoodSource.Curated, FoodSource.OpenFoodFacts])('reads a %s product by its own amount instead of a recipe source', (source) => {
    const { root } = mount(
      foodLogEntryOf({
        name: 'Süt',
        recipeId: null,
        servings: 2,
        nutrients: nutrientsOf({ calories: 130 }),
        product: { source, foodVariantId: 'v-1', offBarcode: source === FoodSource.OpenFoodFacts ? '869000' : null, unitKey: 'g', unitAmount: 1 },
      }),
    );
    const lines = textContent(root);

    expect(lines).toContain('Süt');
    expect(lines.some((line) => line.endsWith(t().diary.sourceRecipe) || line.endsWith(t().diary.sourceQuickAdd))).toBe(false);
  });

  it('names itself for a screen reader with the name, portion and kcal, and opens the entry', () => {
    const { root, onPress, entry } = mount();
    const label = root.find((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['accessibilityLabel'] === 'string').props['accessibilityLabel'] as string;

    expect(label.startsWith('Menemen, ')).toBe(true);
    expect(label.endsWith('300 kcal')).toBe(true);
    pressByLabel(root, label);
    expect(onPress).toHaveBeenCalledWith(entry);
  });

  it('dims while pressed', () => {
    const { root } = mount();

    expect(resolvePressStyles(root, { pressed: true }).length).toBeGreaterThan(0);
  });
});
