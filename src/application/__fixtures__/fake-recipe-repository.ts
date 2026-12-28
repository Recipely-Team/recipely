import type { FakeRecipeRepositoryConfig } from "@application/__fixtures__/fake-recipe-repository-config";
import type { GenerateRecipeCall } from "@application/__fixtures__/generate-recipe-call";
import type { RefineRecipeCall } from "@application/__fixtures__/refine-recipe-call";
import { ValueConstants } from "@core/constants";
import type { MediaItem } from "@domain/recipes/media/media-item";
import { MediaType } from "@domain/recipes/media/media-type";
import { type Failure, UnknownFailure } from "@core/failure";
import type { Result } from "@core/result/result";
import { fail, ok } from "@core/result/result-helpers";
import type { ChatMessage } from "@domain/drafts/chat-message";
import type { DraftRecipeSnapshot } from "@domain/drafts/draft-recipe-snapshot";
import type { CreateRecipeInput } from "@domain/recipes/create/create-recipe-input";
import type { CreateRecipeProgressCallback } from "@domain/recipes/create/create-recipe-progress-callback";
import type { ImportJob } from "@domain/recipes/import/import-job";
import type { RecipeFilters } from "@domain/recipes/list/recipe-filters";
import type { RecipeEntity } from "@domain/recipes/recipe-entity";
import type { RecipeDetail } from "@domain/recipes/recipe-detail";
import type { RecipeRepositoryInterface } from "@domain/recipes/recipe-repository-interface";
import type { RecipeSummaryEntity } from "@domain/recipes/recipe-summary-entity";
import type { RefinedRecipe } from "@domain/recipes/refine/refined-recipe";
import type { ImportFileBatch } from "@domain/recipes/import-file/import-file-batch";
import type { FileImportReceipt } from "@domain/recipes/import-file/file-import-receipt";
import type { EditRecipeInput } from "@domain/recipes/edit/edit-recipe-input";
import type { PublishOutcome } from "@domain/recipes/publishing/publish-outcome";
import type { CoverRemoval } from "@domain/recipes/publishing/cover-removal";
import type { RecipeNoteText } from '@domain/recipes/notes/recipe-note-text';
import type { Page } from '@domain/common/page';

/**
 * In-memory test double for `RecipeRepositoryInterface`. Returns pre-configured
 * `Result` values for each operation. The `generateRecipe` method additionally
 * records call arguments in `lastGenerateCall` and increments `generateCallCount`
 * so tests can assert on invocation details without a spy framework.
 */
export class FakeRecipeRepository implements RecipeRepositoryInterface {
  // Public so tests can assert on the last call without a getter ceremony.
  lastGenerateCall: GenerateRecipeCall | null = null;
  generateCallCount = ValueConstants.zero;
  lastRefineCall: RefineRecipeCall | null = null;
  refineCallCount = ValueConstants.zero;

  constructor(private readonly config: FakeRecipeRepositoryConfig = {}) {}

  listActiveRecipes(
    _filters?: RecipeFilters,
  ): Promise<Result<Page<RecipeSummaryEntity>, Failure>> {
    return Promise.resolve(
      this.config.listActiveRecipesResult ??
        fail(new UnknownFailure("not configured")),
    );
  }

  listTrendingRecipes(
    _limit?: number,
  ): Promise<Result<RecipeSummaryEntity[], Failure>> {
    return Promise.resolve(
      this.config.listTrendingRecipesResult ??
        fail(new UnknownFailure("not configured")),
    );
  }

  readonly keptOffline: string[] = [];

  keepOffline(ids: readonly string[]): Promise<void> {
    this.keptOffline.push(...ids);
    return Promise.resolve();
  }

  listMyRecipes(_page?: number): Promise<Result<Page<RecipeSummaryEntity>, Failure>> {
    return Promise.resolve(
      this.config.listMyRecipesResult ??
        fail(new UnknownFailure("not configured")),
    );
  }

  getRecipe(_id: string): Promise<Result<RecipeDetail, Failure>> {
    const result = this.config.getRecipeResult ?? fail(new UnknownFailure("not configured"));
    return Promise.resolve(result.ok ? ok({ recipe: result.value, likedByMe: false }) : result);
  }

  /** The last create payload, so a test can see what reached the port. */
  lastCreateInput: CreateRecipeInput | null = null;

  createRecipe(
    input: CreateRecipeInput,
    _onProgress?: CreateRecipeProgressCallback,
  ): Promise<Result<RecipeEntity, Failure>> {
    this.lastCreateInput = input;
    return Promise.resolve(
      this.config.createRecipeResult ??
        fail(new UnknownFailure("not configured")),
    );
  }

  generateRecipe(prompt: string): Promise<Result<RecipeEntity, Failure>> {
    this.lastGenerateCall = { prompt };
    this.generateCallCount++;
    return Promise.resolve(
      this.config.generateRecipeResult ??
        ok(undefined as unknown as RecipeEntity),
    );
  }

  /** Records the URL so a test can assert the queue was asked, not the pipeline. */
  lastEnqueueImportCall: { url: string } | null = null;

  enqueueInstagramImport(url: string): Promise<Result<ImportJob, Failure>> {
    this.lastEnqueueImportCall = { url };
    return Promise.resolve(
      this.config.enqueueInstagramImportResult ??
        ok(undefined as unknown as ImportJob),
    );
  }

  getImportJob(id: string): Promise<Result<ImportJob, Failure>> {
    return Promise.resolve(
      this.config.getImportJobResult ??
        ok({
          id,
          status: "queued",
          draftId: null,
          errorKey: null,
        } as ImportJob),
    );
  }

  refineRecipe(
    currentRecipe: DraftRecipeSnapshot,
    instruction: string,
    history: readonly ChatMessage[],
  ): Promise<Result<RefinedRecipe, Failure>> {
    this.lastRefineCall = { currentRecipe, instruction, history };
    this.refineCallCount++;
    return Promise.resolve(
      this.config.refineRecipeResult ??
        ok(undefined as unknown as RefinedRecipe),
    );
  }

  /** What was written to notes, newest last; `null` is a deletion. */
  readonly noteCalls: { recipeId: string; text: string | null }[] = [];

  saveRecipeNote(recipeId: string, note: RecipeNoteText): Promise<Result<void, Failure>> {
    this.noteCalls.push({ recipeId, text: note.value });
    return Promise.resolve(this.config.recipeNoteResult ?? ok(undefined));
  }

  deleteRecipeNote(recipeId: string): Promise<Result<void, Failure>> {
    this.noteCalls.push({ recipeId, text: null });
    return Promise.resolve(this.config.recipeNoteResult ?? ok(undefined));
  }

  deleteRecipe(_id: string): Promise<Result<void, Failure>> {
    return Promise.resolve(
      this.config.deleteRecipeResult ?? ok(undefined as void),
    );
  }

  addRecipePhoto(
    _recipeId: string,
    _fileUri: string,
    _fileName: string,
    _mimeType: string,
  ): Promise<Result<MediaItem, Failure>> {
    return Promise.resolve(
      this.config.addRecipePhotoResult ??
        ok({ id: 'media-1', type: MediaType.Image, url: 'https://example.test/p.jpg' }),
    );
  }

  removeRecipePhoto(_recipeId: string, _mediaId: string): Promise<Result<void, Failure>> {
    return Promise.resolve(this.config.removeRecipePhotoResult ?? ok(undefined as void));
  }

  /** The batch the last file import was asked to read, so a test can see it reached the port. */
  lastImportFilesCall: ImportFileBatch | null = null;

  importRecipeFromFiles(batch: ImportFileBatch, _note: string | null = null): Promise<Result<FileImportReceipt, Failure>> {
    this.lastImportFilesCall = batch;
    return Promise.resolve(this.config.importRecipeFromFilesResult ?? ok({ draftId: 'draft-1' }));
  }

  removeRecipeCover(_recipeId: string): Promise<Result<CoverRemoval, Failure>> {
    return Promise.resolve(this.config.removeRecipeCoverResult ?? ok({ image: '', removedMediaIds: [] }));
  }

  /** The last edit sent, so a test can see what reached the port. */
  lastUpdateCall: { id: string; input: EditRecipeInput } | null = null;

  updateRecipe(id: string, input: EditRecipeInput): Promise<Result<RecipeEntity, Failure>> {
    this.lastUpdateCall = { id, input };
    return Promise.resolve(this.config.updateRecipeResult ?? fail(new UnknownFailure("not configured")));
  }

  publishRecipe(_id: string): Promise<Result<PublishOutcome, Failure>> {
    return Promise.resolve(
      this.config.publishRecipeResult ?? ok({ isPublished: true, moderationStatus: 'approved' }),
    );
  }

  unpublishRecipe(_id: string): Promise<Result<PublishOutcome, Failure>> {
    return Promise.resolve(
      this.config.unpublishRecipeResult ?? ok({ isPublished: false, moderationStatus: 'unreviewed' }),
    );
  }
}
