import type { IngredientContent } from '@domain/recipes/contents/ingredient-content';

/** What the server found in a recipe's ingredients, with the lines it read. */
export interface IngredientReading {
  readonly ingredients: readonly string[];
  readonly contents: readonly IngredientContent[];
}
