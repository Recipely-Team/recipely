import type { IngredientReading } from '@domain/recipes/contents/ingredient-reading';
import type { StepIngredientMap } from '@domain/recipes/steps/step-ingredient-map';
import type { MediaItem } from '@domain/recipes/media/media-item';
import type { Difficulty } from '@domain/recipes/difficulty';

/**
 * The live, inline-editable working model of a recipe inside the unified AI
 * create flow. Cuisine is an opaque taxonomy key chosen from the backend
 * catalog (no longer free text, and not narrowed to the local enum); `null`
 * means the user has not picked one yet. `category` is always set (defaulting
 * to the generated recipe's category) so publishing preserves it.
 */
export interface EditableRecipe {
  name: string;
  cuisine: string | null;
  category: string;
  difficulty: Difficulty;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  servings: number;
  ingredients: string[];
  instructions: string[];
  media: MediaItem[];
  /** The AI's tips for this recipe, shown read-only and published with it; none for a hand-written one. */
  tips: string[];
  /** Which ingredients each step adds, with the lines it was written for; `null` when nobody said. */
  stepMap: StepIngredientMap | null;
  /** What the server read in the ingredients, with the lines it read; `null` when it has read none of them. */
  reading: IngredientReading | null;
}
