import { RecipeCategory } from '@domain/recipes/taxonomy/recipe-category';
import { Difficulty } from '@domain/recipes/difficulty';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { EditableDefaults } from '@presentation/app/create-recipe/model/drafting/editable-defaults';
import { Chars } from '@shared-kernel/core';

/** A pristine editable model, for "start from a blank recipe". */
export const emptyEditable = (): EditableRecipe => ({
  name: Chars.empty,
  cuisine: null,
  category: RecipeCategory.MainCourse,
  difficulty: Difficulty.Easy,
  prepTimeMinutes: EditableDefaults.prepTimeMinutes,
  cookTimeMinutes: EditableDefaults.cookTimeMinutes,
  servings: EditableDefaults.servings,
  ingredients: [Chars.empty],
  instructions: [Chars.empty],
  media: [],
  tips: [],
  stepMap: null,
  reading: null,
});
