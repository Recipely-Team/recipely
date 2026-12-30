import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { RecipeEntity } from '@domain/recipes/recipe-entity';
import type { RecipeDetail } from '@domain/recipes/recipe-detail';
import type { ImportJob } from '@domain/recipes/import/import-job';
import type { RefinedRecipe } from '@domain/recipes/refine/refined-recipe';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import type { DraftRecipeSnapshot } from '@domain/drafts/draft-recipe-snapshot';
import type { RecipeFilters } from '@domain/recipes/list/recipe-filters';
import type { CreateRecipeInput } from '@domain/recipes/create/create-recipe-input';
import type { CreateRecipeProgressCallback } from '@domain/recipes/create/create-recipe-progress-callback';
import type { MediaItem } from '@domain/recipes/media/media-item';
import type { ChatMessage } from '@domain/drafts/chat-message';
import type { ImportFileBatch } from '@domain/recipes/import-file/import-file-batch';
import type { FileImportReceipt } from '@domain/recipes/import-file/file-import-receipt';
import type { EditRecipeInput } from '@domain/recipes/edit/edit-recipe-input';
import type { PublishOutcome } from '@domain/recipes/publishing/publish-outcome';
import type { CoverRemoval } from '@domain/recipes/publishing/cover-removal';
import type { RecipeNoteText } from '@domain/recipes/notes/recipe-note-text';
import type { Page } from '@domain/common/page';

export interface RecipeRepositoryInterface {
  listActiveRecipes(filters?: RecipeFilters): Promise<Result<Page<RecipeSummaryEntity>, Failure>>;
  /** Trending recipes for the discover rail, backed by `GET /recipes/trending`. */
  listTrendingRecipes(limit?: number): Promise<Result<RecipeSummaryEntity[], Failure>>;
  listMyRecipes(page?: number, search?: string): Promise<Result<Page<RecipeSummaryEntity>, Failure>>;
  /** Stores a copy of each recipe this device has none of, one request at a time; stops quietly at the first that fails. */
  keepOffline(ids: readonly string[]): Promise<void>;
  /** `isView` false: the app reads it for itself (a new language), so it is not counted as somebody opening it. */
  getRecipe(id: string, isView?: boolean): Promise<Result<RecipeDetail, Failure>>;
  createRecipe(
    input: CreateRecipeInput,
    onProgress?: CreateRecipeProgressCallback,
  ): Promise<Result<RecipeEntity, Failure>>;
  generateRecipe(prompt: string): Promise<Result<RecipeEntity, Failure>>;
  /**
   * Queues an Instagram import and returns immediately with a receipt.
   *
   * The pipeline takes 59-128 s, which a request held open from a
   * backgrounded app loses outright, so the work goes to a worker and the user
   * is told by notification.
   */
  enqueueInstagramImport(url: string): Promise<Result<ImportJob, Failure>>;

  /**
   * Reads a queued import back.
   *
   * A push is not a delivery guarantee — notifications can be off, the token
   * stale, the phone offline — so a screen that is open needs a way to see the
   * result without one.
   */
  getImportJob(id: string): Promise<Result<ImportJob, Failure>>;

  /**
   * Reads photos of a recipe's pages, or a PDF, into a draft and returns its id.
   *
   * Synchronous, unlike the link import: a reading takes 10-30 s, so it holds
   * the request open on its own timeout rather than going through the queue.
   */
  importRecipeFromFiles(batch: ImportFileBatch, note: string | null): Promise<Result<FileImportReceipt, Failure>>;
  /**
   * Refines an in-progress recipe against a free-text instruction and returns a
   * `RefinedRecipe` read model: the full preview `Recipe` plus the AI's
   * natural-language `summary` / `suggestion`. The recipe is NOT persisted
   * (same contract as `generateRecipe`); the locale rides the
   * `Accept-Language` header.
   */
  refineRecipe(
    currentRecipe: DraftRecipeSnapshot,
    instruction: string,
    history: readonly ChatMessage[],
  ): Promise<Result<RefinedRecipe, Failure>>;
  /**
   * Adds one photo to a recipe the caller owns; it becomes the cover when the
   * recipe has none. The backend judges the photo before it stores it, so this can fail with a
   * refusal about the picture rather than about the request.
   */
  addRecipePhoto(
    recipeId: string,
    fileUri: string,
    fileName: string,
    mimeType: string,
  ): Promise<Result<MediaItem, Failure>>;

  /** Removes one photo from a recipe the caller owns. */
  removeRecipePhoto(recipeId: string, mediaId: string): Promise<Result<void, Failure>>;

  /**
   * Removes the cover photo everywhere it appears; the next gallery photo
   * becomes the cover. The owner's way to take a website's photo back off.
   */
  removeRecipeCover(recipeId: string): Promise<Result<CoverRemoval, Failure>>;

  /** Changes a PRIVATE recipe; a published one has to be taken back first. */
  updateRecipe(id: string, input: EditRecipeInput): Promise<Result<RecipeEntity, Failure>>;

  /** Offers a private recipe for publishing; the moderator's answer comes back. */
  publishRecipe(id: string): Promise<Result<PublishOutcome, Failure>>;

  /** Takes a published or in-review recipe back to private. */
  unpublishRecipe(id: string): Promise<Result<PublishOutcome, Failure>>;

  /** Writes the caller's private note on a recipe, over the one before. */
  saveRecipeNote(recipeId: string, note: RecipeNoteText): Promise<Result<void, Failure>>;

  /** Removes the caller's private note on a recipe. */
  deleteRecipeNote(recipeId: string): Promise<Result<void, Failure>>;

  deleteRecipe(id: string): Promise<Result<void, Failure>>;
}
