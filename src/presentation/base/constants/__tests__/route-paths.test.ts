import { RoutePaths } from '@presentation/base/constants/route-paths';

describe('RoutePaths builders', () => {
  it('puts the game id in the query, encoded', () => {
    expect(RoutePaths.gamePlay('tiny diner/1')).toBe('/games/play?game=tiny%20diner%2F1');
  });

  it('builds the cook page path that the cook pattern then matches back to the same id', () => {
    const path = RoutePaths.recipeCook('r-42');

    expect(path).toBe('/recipes/r-42/cook');
    expect(RoutePaths.recipeCookPattern.exec(path)?.[1]).toBe('r-42');
  });

  it('keeps a slash in a recipe id inside one path segment for the cook page', () => {
    expect(RoutePaths.recipeCook('a/b')).toBe('/recipes/a%2Fb/cook');
  });

  it('builds a comment deep link with both ids encoded', () => {
    expect(RoutePaths.recipeComment('r 1', 'c&2')).toBe('/recipes/r%201?commentId=c%262');
  });

  it('builds the recipe detail path that the detail pattern matches back', () => {
    expect(RoutePaths.recipeDetailPattern.exec(RoutePaths.recipeDetail('r-7'))?.[1]).toBe('r-7');
  });
});
