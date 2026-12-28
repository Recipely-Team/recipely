import { Container } from '@core/di/container';
import { ok } from '@core/result/result-helpers';
import { recipePageOf } from '@application/__fixtures__/recipe-page-of';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';
import { registerListSearch } from '@application/di/features/register-list-search';
import { registerRecipes } from '@application/di/features/register-recipes';
import { TOKENS } from '@application/di/tokens';
import { RecipeListScope } from '@application/recipes/list-search/recipe-list-scope';

const answer = () => jest.fn(async () => ok(recipePageOf([recipeSummaryOf('found')])));

const setup = () => {
  const ports = { listFavorites: answer(), listLiked: answer(), listMyRecipes: answer(), listRecipes: answer(), keepOffline: jest.fn(async () => undefined) };
  const container = new Container();
  for (const token of [TOKENS.FavoritesRepository, TOKENS.LikeRepository, TOKENS.RecipeRepository, TOKENS.CollectionRepository]) container.register(token, () => ports);
  const recipes = registerRecipes(container);
  const { recipeListSearchStore } = registerListSearch(container, recipes);
  return { ports, recipes, search: recipeListSearchStore };
};

describe('search inside one list', () => {
  it.each([
    [RecipeListScope.Saved, 'listFavorites', [1, 'egg']],
    [RecipeListScope.Liked, 'listLiked', [1, 'egg']],
    [RecipeListScope.Created, 'listMyRecipes', [1, 'egg']],
    ['c-1', 'listRecipes', ['c-1', 1, 20, 'egg']],
  ] as const)('asks the %s list, and no other', async (listId, port, args) => {
    const { ports, search } = setup();

    await search.getState().search(listId, 'egg');

    expect(ports[port].mock.calls).toEqual([args]);
    const asked = (['listFavorites', 'listLiked', 'listMyRecipes', 'listRecipes'] as const).filter((name) => ports[name].mock.calls.length > 0);
    expect(asked).toEqual([port]);
  });

  // A saved recipe past the first page is not in the loaded rows, so its card showed an empty bookmark.
  it.each([[RecipeListScope.Saved, true], ['c-1', true], [RecipeListScope.Liked, false], [RecipeListScope.Created, false]])(
    'a match in %s has its bookmark filled: %s',
    async (listId, isSaved) => {
      const { recipes, search } = setup();

      await search.getState().search(listId, 'egg');

      expect(recipes.savedRecipesStore.getState().has('found')).toBe(isSaved);
    },
  );
});

describe('saved recipes for offline', () => {
  it('are fetched ahead when the saved list lands, once, and not while it is still loading', async () => {
    const { ports, recipes } = setup();

    await recipes.savedRecipesStore.getState().loadSaved();
    recipes.savedRecipesStore.getState().addLocal('another');

    expect(ports.keepOffline.mock.calls).toEqual([[['found']]]);
  });
});
