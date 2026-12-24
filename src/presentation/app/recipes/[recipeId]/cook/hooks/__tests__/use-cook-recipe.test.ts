import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { CookRecipeStatus } from '@presentation/app/recipes/[recipeId]/cook/model/cook-recipe-status';
import { useCookRecipe } from '@presentation/app/recipes/[recipeId]/cook/hooks/use-cook-recipe';

const SOUP = recipeEntityOf({ id: 'soup', instructions: ['Pişir'] });
const NO_STEPS = recipeEntityOf({ id: 'soup', instructions: [] });

const mount = (recipeId: string, options: { byId?: Record<string, unknown>; local?: unknown } = {}) => {
  const load = jest.fn(async () => undefined);
  const recipeDetailStore = createStore(() => ({ byId: options.byId ?? {}, load }));
  const recipeAuthoringStore = createStore(() => ({ findById: () => options.local }));
  const hook = renderHookIn(() => useCookRecipe(recipeId), { recipeDetailStore, recipeAuthoringStore } as unknown as Partial<ApplicationStores>);
  return { hook, load };
};

describe('useCookRecipe', () => {
  it('cooks a recipe the user just wrote straight away, without asking the server', () => {
    const { hook, load } = mount('soup', { local: SOUP });

    expect(hook.current).toEqual({ status: CookRecipeStatus.Ready, recipe: SOUP });
    expect(load).not.toHaveBeenCalled();
  });

  it('asks the server for a recipe it knows nothing about, and shows loading meanwhile', () => {
    const { hook, load } = mount('soup');

    expect(load).toHaveBeenCalledWith('soup');
    expect(hook.current).toEqual({ status: CookRecipeStatus.Loading });
  });

  it('does not ask for a blank id', () => {
    const { hook, load } = mount('');

    expect(load).not.toHaveBeenCalled();
    expect(hook.current.status).toBe(CookRecipeStatus.Loading);
  });

  it('does not ask again while the server is already answering', () => {
    const { hook, load } = mount('soup', { byId: { soup: { status: StoreStatus.Loading } } });

    expect(load).not.toHaveBeenCalled();
    expect(hook.current.status).toBe(CookRecipeStatus.Loading);
  });

  it('is ready once the server delivered the recipe', () => {
    const { hook } = mount('soup', { byId: { soup: { status: StoreStatus.Loaded, recipe: SOUP } } });

    expect(hook.current).toEqual({ status: CookRecipeStatus.Ready, recipe: SOUP });
  });

  it('says a recipe without steps is empty, rather than opening a blank cook mode', () => {
    const { hook } = mount('soup', { byId: { soup: { status: StoreStatus.Loaded, recipe: NO_STEPS } } });

    expect(hook.current).toEqual({ status: CookRecipeStatus.Empty, recipe: NO_STEPS });
  });

  it('carries the failure when the server could not deliver it', () => {
    const failure = new NetworkFailure('offline');

    const { hook } = mount('soup', { byId: { soup: { status: StoreStatus.Error, failure } } });

    expect(hook.current).toEqual({ status: CookRecipeStatus.Error, failure });
  });
});
