import type { MediaItem } from '@domain/recipes/media/media-item';
import type { RecipeEntity } from '@domain/recipes/recipe-entity';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { EditableDefaults } from '@presentation/app/create-recipe/model/drafting/editable-defaults';
import { Chars, Numbers } from '@shared-kernel/core';

/**
 * Seeds the editor from a recipe the AI generated or the app loaded.
 *
 * Zeroes fall back to the defaults rather than through: a recipe claiming to
 * take no time and serve nobody is missing data, not a statement. `prevMedia`
 * survives an incoming recipe with no images so a photo the user already
 * picked is not thrown away by a regenerate.
 */
export const recipeToEditable = (
  recipe: RecipeEntity,
  prevMedia: readonly MediaItem[],
): EditableRecipe => ({
  name: recipe.name,
  cuisine: recipe.cuisine,
  category: recipe.category,
  difficulty: recipe.difficulty,
  prepTimeMinutes:
    recipe.prepTimeMinutes > Numbers.zero ? recipe.prepTimeMinutes : EditableDefaults.prepTimeMinutes,
  cookTimeMinutes:
    recipe.cookTimeMinutes > Numbers.zero ? recipe.cookTimeMinutes : EditableDefaults.cookTimeMinutes,
  servings: recipe.servings > Numbers.zero ? recipe.servings : EditableDefaults.servings,
  ingredients:
    recipe.ingredients.length > Numbers.zero ? [...recipe.ingredients] : [Chars.empty],
  instructions:
    recipe.instructions.length > Numbers.zero ? [...recipe.instructions] : [Chars.empty],
  media: recipe.media.length > Numbers.zero ? [...recipe.media] : [...prevMedia],
  tips: [...recipe.tips],
  stepMap:
    recipe.stepIngredients === null
      ? null
      : { ingredients: recipe.ingredients, instructions: recipe.instructions, byStep: recipe.stepIngredients },
  reading: recipe.contents === null ? null : { ingredients: recipe.ingredients, contents: recipe.contents },
});
