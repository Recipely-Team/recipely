/** The web recipe sidebar: a tickable ingredient list with group headings, the meta rows and the nutrition panel. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), usePathname: () => '/recipes/recipe-1' }));
jest.mock('@presentation/app/recipes/[recipeId]/items/shopping/add-to-shopping-button', () => ({ AddToShoppingButton: (): null => null }));
jest.mock('@presentation/app/recipes/[recipeId]/items/diary/add-to-diary-button', () => ({ AddToDiaryButton: (): null => null }));
jest.mock('@presentation/app/recipes/[recipeId]/items/diary/add-to-plan-button', () => ({ AddToPlanButton: (): null => null }));

import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { WebRecipeDetailSidebar } from '@presentation/app/recipes/[recipeId]/body/web-recipe-detail-sidebar';
import { portionScalingFixture } from '@presentation/app/recipes/[recipeId]/model/portions/__fixtures__/portion-scaling-fixture';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const LINES = ['# Sauce', '2 eggs', '1 tomato'];

const mount = (checked: readonly boolean[], onToggle = jest.fn()): ReturnType<typeof renderComponent> =>
  renderComponent(
    <WebRecipeDetailSidebar
      recipe={recipeEntityOf({ prepTimeMinutes: 5, cookTimeMinutes: 10 })}
      checkedIngredients={checked}
      portions={portionScalingFixture({ servings: 6, ingredients: LINES })}
      onToggleIngredient={onToggle}
      isNutritionCalculating={false}
    />,
  );

describe('WebRecipeDetailSidebar', () => {
  it('lists the ingredients under their group heading, which is not tickable', () => {
    const { root } = mount([false, false, false]);

    expect(textContent(root)).toEqual(expect.arrayContaining(['Sauce', '2 eggs', '1 tomato']));
    expect(root.findAll((n) => n.props['accessibilityRole'] === 'header' && typeof n.props['onPress'] !== 'function')).not.toHaveLength(0);
    expect(() => pressByLabel(root, 'Sauce')).toThrow();
  });

  it('counts the ticked ingredients out of the real ones, leaving the heading out', () => {
    const { root } = mount([false, true, false]);

    expect(textContent(root)).toContain('1/2');
  });

  it('toggles the ingredient at its own position, counting the heading', () => {
    const onToggle = jest.fn();
    const { root } = mount([false, false, false], onToggle);

    pressByLabel(root, '1 tomato');

    expect(onToggle).toHaveBeenCalledWith(2);
  });

  it('marks a ticked ingredient as checked for a screen reader', () => {
    const { root } = mount([false, true, false]);

    const state = (label: string): unknown => root.find((n) => n.props['accessibilityLabel'] === label && n.props['accessibilityRole'] === 'checkbox').props['accessibilityState'];

    expect(state('2 eggs')).toEqual({ checked: true });
    expect(state('1 tomato')).toEqual({ checked: false });
  });

  it('treats an ingredient with no tick state yet as not ticked', () => {
    const { root } = mount([]);

    const node = root.find((n) => n.props['accessibilityLabel'] === '2 eggs' && n.props['accessibilityRole'] === 'checkbox');

    expect(node.props['accessibilityState']).toEqual({ checked: false });
  });

  it('shows the cook and prep times and the servings on the meta rows', () => {
    const { root } = mount([false, false, false]);

    expect(textContent(root)).toEqual(expect.arrayContaining([t().recipes.prepTime, t().recipes.cookTime, t().recipes.servings, '6']));
  });
});
