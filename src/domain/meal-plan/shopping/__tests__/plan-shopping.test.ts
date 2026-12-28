import { PlanShopping } from '@domain/meal-plan/shopping/plan-shopping';

describe('PlanShopping', () => {
  it('buys the planned servings for everybody who eats', () => {
    const shopping = PlanShopping.of([{ recipeId: 'r', recipeName: 'Pilaf', plannedServings: 1, recipeServings: 2, ingredients: ['200 g rice'] }]);
    expect(shopping.linesFor(1)[0]?.drafts[0]).toMatchObject({ quantity: 100 });
    expect(shopping.linesFor(4)[0]?.drafts[0]).toMatchObject({ quantity: 400 });
  });
});
