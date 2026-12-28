import { ValueConstants } from '@core/constants';
import { IngredientLine } from '@domain/recipes/ingredients/ingredient-line';
import type { IngredientContent } from '@domain/recipes/contents/ingredient-content';
import type { IngredientReading } from '@domain/recipes/contents/ingredient-reading';

/**
 * A reading carried over to the ingredients as they stand now, after the cook has edited them.
 *
 * @remarks
 * - **A line is followed by its exact text only.** One that was reworded was not read, however
 *   little changed: "milk" for "oat milk" is one word.
 * - **`hasUnread` says some ingredient was not read**, so nobody takes the rest for all of it.
 */
export const readingOfLines = (
  reading: IngredientReading,
  lines: readonly string[],
): { readonly contents: readonly IngredientContent[]; readonly hasUnread: boolean } => {
  const read = reading.ingredients.map((line) => line.trim());
  let hasUnread = false;
  const contents = lines.flatMap((text, line) => {
    if (!IngredientLine.of(text).isIngredient) return [];
    const before = read.indexOf(text.trim());
    if (before === ValueConstants.minusOne) {
      hasUnread = true;
      return [];
    }
    return reading.contents.filter((content) => content.line === before).map((content) => ({ ...content, line }));
  });
  return { contents, hasUnread };
};
