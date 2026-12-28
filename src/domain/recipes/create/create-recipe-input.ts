import type { Difficulty } from '@domain/recipes/difficulty';
import type { RecipeMediaUpload } from '@domain/recipes/media/recipe-media-upload';
import type { RecipeVisibilityType } from '@domain/recipes/publishing/recipe-visibility';

export interface CreateRecipeInput {
  name: Record<string, string>;
  // Opaque backend taxonomy key.
  cuisine: string;
  category: string;
  difficulty: Difficulty;
  ingredients: Record<string, string[]>;
  instructions: Record<string, string[]>;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  servings: number;
  // Ordered gallery (cover first), as LOCAL files to upload.
  media: RecipeMediaUpload[];
  /**
   * A cover the backend already hosts, passed through instead of uploaded.
   *
   * An Instagram import comes back with a frame the importer lifted out of the
   * video and stored server-side, so the editor already has a picture. Sending
   * that URL back as a file would ask the device to upload something it never
   * had — the create endpoint takes it as a plain field and uses it when no
   * file is uploaded. Anything in `media` wins over this: a photo the user
   * picked themselves should beat one a machine chose for them.
   */
  imageUrl?: string;
  rating?: number;
  tags?: Record<string, string[]>;
  mealType?: Record<string, string[]>;
  /** Short cooking tips per locale (the AI writes 2–5); omitted when there are none. */
  tips?: Record<string, string[]>;
  /** One list per instruction: 0-based positions in `ingredients`. Absent when unknown. */
  stepIngredients?: number[][];
  /** The app always creates `private`; publishing is its own request. */
  visibility?: RecipeVisibilityType;
  locale?: string;
  /**
   * The draft this recipe is being published from, when there is one.
   *
   * The server uses it to retire the draft: any notification that opens it — an
   * Instagram import announces the draft it produced — is repointed at the new
   * recipe before the row goes. Publishing used to delete the draft in a
   * separate call the server could not connect to this one, which left those
   * notifications pointing at something that no longer existed.
   */
  fromDraftId?: string;
}
