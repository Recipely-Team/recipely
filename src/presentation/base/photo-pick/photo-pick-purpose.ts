/** What a photo is being picked for: says which screen a photo saved from a closed app goes back to. */
export const PhotoPickPurpose = {
  ImportPages: 'importPages',
  RecipeEditor: 'recipeEditor',
  RecipePhoto: 'recipePhoto',
  CookedPhoto: 'cookedPhoto',
  Fridge: 'fridge',
  Avatar: 'avatar',
  MealLog: 'mealLog',
} as const;

export type PhotoPickPurposeType = (typeof PhotoPickPurpose)[keyof typeof PhotoPickPurpose];
