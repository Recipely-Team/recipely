import type { DraftRecipeSnapshot } from '@domain/drafts/draft-recipe-snapshot';
import { realignStepIngredients } from '@domain/recipes/steps/realign-step-ingredients';
import { MediaType } from '@domain/recipes/media/media-type';
import { isHostedMedia } from '@presentation/app/create-recipe/model/saving/is-hosted-media';
import { cleanLines } from '@presentation/app/create-recipe/model/saving/clean-lines';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { CharConstants, ValueConstants } from '@core/constants';
import { guessedLinesOf } from '@domain/drafts/guessed-lines-of';

/**
 * Projects the editor onto the wire snapshot that gets autosaved.
 *
 * @remarks
 * - **Blank lines are dropped rather than persisted.** The editor keeps an
 *   empty row at the end so there is always somewhere to type, and saving those
 *   would make every resumed draft grow a tail of empty ingredients.
 * - **Only media the BACKEND hosts is persisted.** A photo the user just picked
 *   is a `blob:` on web and a `file:`/`content:`/`ph:` URI on device — both
 *   scoped to a session or a cache the OS may clear, so writing one into a
 *   draft records an address that will not resolve when the draft is resumed.
 *   It did not merely lose the photo: publishing a resumed draft then tried to
 *   upload it, and on web `fetch()` of a revoked blob threw, leaving the button
 *   on "Yayınlanıyor…" forever, while on device the cover simply never arrived
 *   and the backend rejected the recipe for a missing image.
 *
 *   Nothing is lost that was not already lost — the editor keeps its own media
 *   in memory, so publishing in the same session is unaffected. Dropping it
 *   here makes a resumed draft honest about having no photo, at the point where
 *   the user can just pick another one.
 * - **`category` comes from the editor now, not from what was carried.** The
 *   editor has always held one (publish reads it from there), but this mapper
 *   only ever re-wrote the carried value — so a GENERATED draft, which carries
 *   nothing, saved no category at all and came back a main course. Writing the
 *   editor's own is safe only because `snapshotToEditable` now reads it back:
 *   while it did not, the editor's value was always the default, and writing it
 *   would have destroyed an imported draft's real one. The two halves ship
 *   together.
 * - **What the editor does not model, it must not delete.** An imported draft
 *   arrives carrying `tags`, `mealType`, `tips`, `nutrition`,
 *   `caloriesPerServing` and a cover `image` — none of which this editor has a
 *   field for. Projecting the editor alone therefore did not merely omit them,
 *   it OVERWROTE them: autosave fires on open, so simply looking at an imported
 *   draft destroyed everything the AI had extracted beyond the basics, cover
 *   included. `carried` is the snapshot the editor was opened with, and those
 *   fields pass through untouched.
 * - **`image` follows the cover the user can actually see.** The editor's first
 *   hosted photo wins, because that is what they chose; with no photo the
 *   carried cover stands. The two must never disagree — a draft whose `image`
 *   said one thing and whose `media` said another is how this started.
 */
export const editableToSnapshot = (
  recipe: EditableRecipe,
  carried?: DraftRecipeSnapshot,
): DraftRecipeSnapshot => {
  const media = recipe.media
    .filter((m) => m.type === MediaType.Image && isHostedMedia(m))
    .map((m) => ({ type: m.type, url: m.url }));
  const cover = media[ValueConstants.zero]?.url ?? carried?.image;
  const ingredients = recipe.ingredients.map((s) => s.trim()).filter((s) => s.length > ValueConstants.zero);
  const instructions = recipe.instructions.map((s) => s.trim()).filter((s) => s.length > ValueConstants.zero);
  const tips = cleanLines(recipe.tips);
  const stepIngredients = recipe.stepMap === null ? null : realignStepIngredients(recipe.stepMap, ingredients, instructions);
  const guessed = carried?.importReading !== undefined || carried?.guessedLines !== undefined ? guessedLinesOf(carried) : null;

  return {
    name: recipe.name,
    cuisine: recipe.cuisine ?? CharConstants.empty,
    difficulty: recipe.difficulty,
    prepTimeMinutes: recipe.prepTimeMinutes,
    cookTimeMinutes: recipe.cookTimeMinutes,
    servings: recipe.servings,
    ingredients,
    instructions,
    media,
    category: recipe.category,
    ...(cover !== undefined ? { image: cover } : {}),
    ...(carried?.tags !== undefined ? { tags: carried.tags } : {}),
    ...(carried?.mealType !== undefined ? { mealType: carried.mealType } : {}),
    ...(tips.length > ValueConstants.zero ? { tips } : {}),
    ...(stepIngredients !== null ? { stepIngredients } : {}),
    ...(carried?.nutrition !== undefined ? { nutrition: carried.nutrition } : {}),
    // The guessed lines still unedited, so a resumed draft keeps the right chips.
    ...(guessed !== null ? { guessedLines: [...ingredients, ...instructions].filter((line) => guessed.has(line)) } : {}),
    ...(carried?.caloriesPerServing !== undefined
      ? { caloriesPerServing: carried.caloriesPerServing }
      : {}),
  };
};
