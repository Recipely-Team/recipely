import { readingOfLines } from '@domain/recipes/contents/reading-of-lines';
import { IngredientList } from '@domain/recipes/ingredients/ingredient-list';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { DietNotice } from '@presentation/base/widgets/diet/diet-notice';
import { ValueConstants } from '@core/constants';

export interface PreviewDietNoticeProps {
  recipe: EditableRecipe;
}

/** What the cook avoids in the recipe being written; nothing until it has an ingredient. */
export const PreviewDietNotice = ({ recipe }: PreviewDietNoticeProps): React.JSX.Element | null => {
  if (IngredientList.of(recipe.ingredients).filledCount === ValueConstants.zero) return null;
  const now = recipe.reading === null ? null : readingOfLines(recipe.reading, recipe.ingredients);
  return <DietNotice contents={now?.contents ?? null} lines={recipe.ingredients} hasUnread={now?.hasUnread ?? false} />;
};
