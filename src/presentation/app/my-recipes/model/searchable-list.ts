import { RecipeListScope } from '@application/recipes/list-search/recipe-list-scope';
import { TabType } from '@presentation/app/my-recipes/model/tab-type';

/** Which list each tab's search stays inside; drafts are not recipes yet and cannot be searched. */
export const SEARCHABLE_LIST: Readonly<Record<TabType, string | null>> = {
  [TabType.Saved]: RecipeListScope.Saved,
  [TabType.Liked]: RecipeListScope.Liked,
  [TabType.Created]: RecipeListScope.Created,
  [TabType.Drafts]: null,
};
