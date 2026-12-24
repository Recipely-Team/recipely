import { Difficulty } from '@domain/recipes/difficulty';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { recipeFacts } from '@presentation/app/recipes/[recipeId]/model/recipe-facts';

describe('recipeFacts', () => {
  it('gives the assistant nothing for a recipe that is not on screen', () => {
    expect(recipeFacts(null)).toEqual([]);
  });

  it('states times, servings and difficulty as key=value facts', () => {
    const facts = recipeFacts(recipeEntityOf({ prepTimeMinutes: 5, cookTimeMinutes: 10, servings: 2, caloriesPerServing: 0 }));

    expect(facts).toEqual(['prepMin=5', 'cookMin=10', 'serves=2', `difficulty=${Difficulty.Easy}`]);
  });

  it('adds calories per serving only when the recipe has them', () => {
    expect(recipeFacts(recipeEntityOf({ caloriesPerServing: 250 }))).toContain('kcalPerServing=250');
    expect(recipeFacts(recipeEntityOf({ caloriesPerServing: 0 })).join()).not.toContain('kcal');
  });

  it('adds each reported nutrition figure, and skips what is not a number', () => {
    const facts = recipeFacts(recipeEntityOf({ nutrition: { protein: 20, fat: 11 } }));

    expect(facts).toEqual(expect.arrayContaining(['protein=20', 'fat=11']));
    expect(facts.join()).not.toContain('carbs');
  });

  it('skips a figure the server sent as a non-number', () => {
    const facts = recipeFacts(recipeEntityOf({ nutrition: { protein: 20, fiber: 'n/a' as unknown as number } }));

    expect(facts.join()).not.toContain('fiber');
  });
});
