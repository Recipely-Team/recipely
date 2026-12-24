import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { FoodSearchGroup } from '@domain/diary/foods/search/food-search-group';
import { ADD_FOOD_SEARCH_DEBOUNCE_MS } from '@presentation/base/widgets/diary/add-food/list/search-debounce';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { usePlanRecipePicker } from '@presentation/base/hooks/meal-plan/use-plan-recipe-picker';

const setup = () => {
  const searchRecipes = jest.fn(async () => undefined);
  const loadMoreRecipes = jest.fn(async () => undefined);
  const recipes = { status: 'idle' };
  const mealPlanStore = createStore(() => ({ recipes, searchRecipes, loadMoreRecipes }));
  const hook = renderHookIn(() => usePlanRecipePicker(), { mealPlanStore } as unknown as Partial<ApplicationStores>);
  return { hook, searchRecipes, loadMoreRecipes, recipes };
};

describe('usePlanRecipePicker', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('lists the saved recipes straight away, unfiltered', () => {
    const { hook, searchRecipes, recipes } = setup();
    act(() => jest.advanceTimersByTime(0));
    expect(hook.current.tab).toBe(FoodSearchGroup.Saved);
    expect(searchRecipes).toHaveBeenCalledWith('', FoodSearchGroup.Saved);
    expect(hook.current.recipes).toBe(recipes);
  });

  it('lists my recipes when that tab opens, ignoring any typed text', () => {
    const { hook, searchRecipes } = setup();
    act(() => hook.current.setQuery('menemen'));
    act(() => hook.current.setTab(FoodSearchGroup.Mine));
    act(() => jest.advanceTimersByTime(0));
    expect(searchRecipes).toHaveBeenLastCalledWith('', FoodSearchGroup.Mine);
  });

  it('waits for typing to pause before searching every recipe, and trims the query', () => {
    const { hook, searchRecipes } = setup();
    act(() => hook.current.setTab(FoodSearchGroup.Recipes));
    act(() => hook.current.setQuery('  çorba  '));
    act(() => jest.advanceTimersByTime(ADD_FOOD_SEARCH_DEBOUNCE_MS - 1));
    expect(searchRecipes).not.toHaveBeenCalledWith('çorba', FoodSearchGroup.Recipes);
    act(() => jest.advanceTimersByTime(1));
    expect(searchRecipes).toHaveBeenCalledWith('çorba', FoodSearchGroup.Recipes);
  });

  it('searches once for a burst of keystrokes, not once per letter', () => {
    const { hook, searchRecipes } = setup();
    act(() => hook.current.setTab(FoodSearchGroup.Recipes));
    act(() => jest.runOnlyPendingTimers());
    searchRecipes.mockClear();
    for (const text of ['m', 'me', 'men']) {
      act(() => hook.current.setQuery(text));
      act(() => jest.advanceTimersByTime(ADD_FOOD_SEARCH_DEBOUNCE_MS / 2));
    }
    act(() => jest.advanceTimersByTime(ADD_FOOD_SEARCH_DEBOUNCE_MS));
    expect(searchRecipes).toHaveBeenCalledTimes(1);
    expect(searchRecipes).toHaveBeenCalledWith('men', FoodSearchGroup.Recipes);
  });

  it('loads the next page and retries the current search on request', () => {
    const { hook, searchRecipes, loadMoreRecipes } = setup();
    act(() => hook.current.loadMore());
    expect(loadMoreRecipes).toHaveBeenCalledTimes(1);
    searchRecipes.mockClear();
    act(() => hook.current.retry());
    expect(searchRecipes).toHaveBeenCalledWith('', FoodSearchGroup.Saved);
  });
});
