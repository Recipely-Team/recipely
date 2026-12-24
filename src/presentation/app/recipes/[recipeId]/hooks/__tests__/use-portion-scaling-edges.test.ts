import { act } from 'react-test-renderer';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { configurePortionChoiceStore } from '@application/recipes/cooking/portion-choice-store';
import type { ApplicationStores } from '@application/di/application-stores';
import type { RecipeEntity } from '@domain/recipes/recipe-entity';
import { UnitSystem } from '@domain/recipes/ingredients/unit-system';
import { RecipeLimits } from '@domain/recipes/recipe-limits';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { usePortionScaling } from '@presentation/app/recipes/[recipeId]/hooks/use-portion-scaling';

const SOUP = recipeEntityOf({ id: 'soup', servings: 2, ingredients: ['1 su bardağı mercimek', 'tuz'] });

const mount = (recipe: RecipeEntity | null) => {
  const portionChoiceStore = configurePortionChoiceStore();
  const hook = renderHookIn(() => usePortionScaling(recipe), { portionChoiceStore } as unknown as Partial<ApplicationStores>);
  return { hook, portionChoiceStore };
};

/** A recipe as the backend could send it, whatever the entity would have accepted. */
const withServings = (servings: number): RecipeEntity => ({ id: 'odd', servings, ingredients: ['2 yumurta'] }) as unknown as RecipeEntity;

describe('usePortionScaling edge cases', () => {
  it('shows nothing and refuses every change before a recipe has loaded', () => {
    const { hook, portionChoiceStore } = mount(null);

    act(() => hook.current.onIncrement());
    act(() => hook.current.onChangeUnitSystem(UnitSystem.Metric));

    expect(hook.current).toMatchObject({ servings: 0, canIncrement: false, canDecrement: false, ingredients: [], unitSystem: UnitSystem.Original });
    expect(portionChoiceStore.getState().byRecipe).toEqual({});
  });

  it.each([[0], [-3], [2.5]])('shows a recipe written for %p servings as written and will not scale it', (count) => {
    const { hook, portionChoiceStore } = mount(withServings(count));

    act(() => hook.current.onIncrement());
    act(() => hook.current.onDecrement());

    expect(hook.current).toMatchObject({ servings: count, canIncrement: false, canDecrement: false, ingredients: ['2 yumurta'] });
    expect(portionChoiceStore.getState().byRecipe).toEqual({});
  });

  it('can still switch the unit system of a recipe whose servings cannot be scaled', () => {
    const { hook } = mount(withServings(0));

    act(() => hook.current.onChangeUnitSystem(UnitSystem.Metric));

    expect(hook.current.unitSystem).toBe(UnitSystem.Metric);
  });

  it('falls back to the recipe servings when the remembered choice is not a valid count', () => {
    const { hook, portionChoiceStore } = mount(SOUP);

    act(() => portionChoiceStore.getState().setServings('soup', 0));

    expect(hook.current.servings).toBe(2);
    expect(hook.current.ingredients).toEqual(['1 su bardağı mercimek', 'tuz']);
  });

  it('stops at the largest serving count and offers only the way back down', () => {
    const { hook, portionChoiceStore } = mount(SOUP);

    act(() => portionChoiceStore.getState().setServings('soup', RecipeLimits.servingsMax));
    act(() => hook.current.onIncrement());

    expect(hook.current.servings).toBe(RecipeLimits.servingsMax);
    expect(hook.current.canIncrement).toBe(false);
    expect(hook.current.canDecrement).toBe(true);
  });

  it('remembers the choice per recipe, so another recipe starts at its own servings', () => {
    const { hook, portionChoiceStore } = mount(SOUP);
    act(() => hook.current.onIncrement());

    expect(portionChoiceStore.getState().byRecipe['soup']?.servings).toBe(3);
    expect(portionChoiceStore.getState().byRecipe['cake']).toBeUndefined();
  });
});
