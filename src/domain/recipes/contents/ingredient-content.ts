import type { ContentKindType } from '@domain/recipes/contents/content-kind';

/** A food the server found in one ingredient line, and what it holds. */
export interface IngredientContent {
  /** 0-based position in the recipe's `ingredients`. */
  readonly line: number;
  /** Which food it is, e.g. `butter`: picks the swap to suggest. */
  readonly food: string;
  readonly kinds: readonly ContentKindType[];
}
