import { mergePlanIngredients } from '@domain/meal-plan/shopping/merge-plan-ingredients';
import type { PlannedRecipeIngredients } from '@domain/meal-plan/shopping/planned-recipe-ingredients';
import type { PlanShoppingLine } from '@domain/meal-plan/shopping/plan-shopping-line';

/**
 * What a planned week needs bought, for however many people eat it.
 *
 * @remarks
 * - **Planned servings are per person**, so the amounts are those times the people eating.
 * - **The people are counted here, not asked of the server**, so a step is instant.
 */
export class PlanShopping {
  private constructor(private readonly recipes: readonly PlannedRecipeIngredients[]) {}

  static of(recipes: readonly PlannedRecipeIngredients[]): PlanShopping {
    return new PlanShopping(recipes);
  }

  linesFor(people: number): PlanShoppingLine[] {
    return mergePlanIngredients(this.recipes.map((recipe) => ({ ...recipe, plannedServings: recipe.plannedServings * people })));
  }
}
