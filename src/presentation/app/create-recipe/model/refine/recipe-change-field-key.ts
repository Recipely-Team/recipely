import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';

/**
 * Every `EditableRecipe` field a refinement can propose a change to. Wider than
 * `CreateRecipeFieldKeyType`: `tips` has no input in the editor (so no error or
 * highlight), but the proposal card still lists what the assistant rewrote.
 * `media` stays out — the refinement carries the photos forward untouched.
 */
export type RecipeChangeFieldKeyType = Exclude<keyof EditableRecipe, 'media'>;
