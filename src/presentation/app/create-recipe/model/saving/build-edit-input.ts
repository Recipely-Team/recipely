import type { EditRecipeInput } from '@domain/recipes/edit/edit-recipe-input';
import { realignStepIngredients } from '@domain/recipes/steps/realign-step-ingredients';
import { CuisineKey } from '@domain/recipes/taxonomy/cuisine-key';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { cleanLines } from '@presentation/app/create-recipe/model/saving/clean-lines';
import { IngredientList } from '@domain/recipes/ingredients/ingredient-list';

/**
 * Builds the PATCH payload for a private recipe from the editor state.
 *
 * Photos are not in it: the edit endpoint takes no media, and the owner adds
 * or removes photos on the recipe page, where each is its own request.
 */
export const buildEditInput = (recipe: EditableRecipe, locale: string): EditRecipeInput => {
  const ingredients = IngredientList.of(recipe.ingredients).cleaned();
  const instructions = cleanLines(recipe.instructions);
  const stepIngredients = recipe.stepMap === null ? null : realignStepIngredients(recipe.stepMap, ingredients, instructions);
  return {
    name: { [locale]: recipe.name.trim() },
    cuisine: recipe.cuisine ?? CuisineKey.Other,
    category: recipe.category,
    difficulty: recipe.difficulty,
    ingredients: { [locale]: ingredients },
    instructions: { [locale]: instructions },
    prepTimeMinutes: recipe.prepTimeMinutes,
    cookTimeMinutes: recipe.cookTimeMinutes,
    servings: recipe.servings,
    ...(stepIngredients !== null ? { stepIngredients } : {}),
  };
};
