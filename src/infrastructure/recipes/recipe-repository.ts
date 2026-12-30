import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import { type RecipeEntity } from '@domain/recipes/recipe-entity';
import type { RecipeDetail } from '@domain/recipes/recipe-detail';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import type { RecipeRepositoryInterface } from '@domain/recipes/recipe-repository-interface';
import type { CreateRecipeInput } from '@domain/recipes/create/create-recipe-input';
import type { CreateRecipeProgressCallback } from '@domain/recipes/create/create-recipe-progress-callback';
import type { RecipeFilters } from '@domain/recipes/list/recipe-filters';
import type { DraftRecipeSnapshot } from '@domain/drafts/draft-recipe-snapshot';
import type { RefinedRecipe } from '@domain/recipes/refine/refined-recipe';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import { toRecipeListQuery } from '@infrastructure/recipes/to-recipe-list-query';
import { ValueConstants } from '@core/constants';
import type { RecipeCopyStore } from '@infrastructure/recipes/offline/recipe-copy-store';
import { isUnreachableFailure } from '@infrastructure/network/errors/is-unreachable-failure';
import { NotFoundFailure } from '@core/failure';
import type { FirstPageCache } from '@infrastructure/network/paging/first-page-cache';
import { toRecipePage } from '@infrastructure/recipes/to-recipe-page';
import { toPageQuery } from '@infrastructure/network/paging/to-page-query';
import { MY_RECIPES_PAGE_SIZE, TRENDING_RECIPES_LIMIT } from '@infrastructure/constants/api/api-paging';
import { AI_REQUEST_TIMEOUT_MS, FILE_IMPORT_TIMEOUT_MS } from '@infrastructure/constants/api/api-timeouts';
import { appendFilePart } from '@infrastructure/network/upload/append-file-part';
import type { MediaDto } from '@infrastructure/recipes/media/media-dto';
import type { MediaItem } from '@domain/recipes/media/media-item';
import { ApiRoutes } from '@infrastructure/constants/api/api-routes';
import type { RecipeDto } from '@infrastructure/recipes/dtos/recipe-dto';
import type { RefineRecipeResponseDto } from '@infrastructure/recipes/refine/refine-recipe-response-dto';
import { toRecipe } from '@infrastructure/recipes/recipe-mapper';
import { mapRecipeSummaries } from '@infrastructure/recipes/map-recipe-summaries';
import { buildCreateRecipeFormData } from '@infrastructure/recipes/create/build-create-recipe-form-data';
import type { GenerateRecipeRequestDto } from '@infrastructure/recipes/dtos/generate-recipe-request-dto';
import type { ImportRecipeRequestDto } from '@infrastructure/recipes/dtos/import-recipe-request-dto';
import type { ImportJobDto } from '@infrastructure/recipes/dtos/import-job-dto';
import type { ImportJob } from '@domain/recipes/import/import-job';
import { toImportJob } from '@infrastructure/recipes/import/to-import-job';
import type { RefineRecipeRequestDto } from '@infrastructure/recipes/refine/refine-recipe-request-dto';
import type { ChatMessage } from '@domain/drafts/chat-message';
import type { ImportFileBatch } from '@domain/recipes/import-file/import-file-batch';
import type { FileImportReceipt } from '@domain/recipes/import-file/file-import-receipt';
import type { FileImportResponseDto } from '@infrastructure/recipes/import-file/file-import-response-dto';
import { buildImportFileFormData } from '@infrastructure/recipes/import-file/build-import-file-form-data';
import type { EditRecipeInput } from '@domain/recipes/edit/edit-recipe-input';
import type { PublishOutcome } from '@domain/recipes/publishing/publish-outcome';
import type { CoverRemoval } from '@domain/recipes/publishing/cover-removal';
import type { PublishOutcomeDto } from '@infrastructure/recipes/publishing/publish-outcome-dto';
import type { CoverRemovalDto } from '@infrastructure/recipes/publishing/cover-removal-dto';
import { toEditRecipeRequest } from '@infrastructure/recipes/edit/to-edit-recipe-request';
import type { RecipeNoteText } from '@domain/recipes/notes/recipe-note-text';
import type { RecipeNoteRequestDto } from '@infrastructure/recipes/notes/recipe-note-request-dto';
import type { Page } from '@domain/common/page';
import type { PageDto } from '@infrastructure/network/paging/page-dto';
import type { RecipeListItemDto } from '@infrastructure/recipes/dtos/recipe-list-item-dto';

/**
 * Implements `RecipeRepositoryInterface` against the Recipely backend. Handles
 * listing, fetching, creating, updating, deleting, and AI-generating recipes
 * via HTTP. Image uploads are handled as multipart form-data with
 * platform-specific blob construction for web vs. native.
 */
/** Tells the API nobody is opening this recipe now, so it is not counted as a view. */
const AHEAD_QUERY = { ahead: true };

/** The field name `imageUpload.single('photo')` reads on the backend. */
const RECIPE_PHOTO_FIELD = 'photo';

export class RecipeRepository implements RecipeRepositoryInterface {
  /** One fetch-ahead at a time, so two lists landing together never ask for the same recipe twice. */
  private keeping: Promise<void> = Promise.resolve();

  constructor(
    private readonly http: AxiosHttpClient,
    private readonly feedCache?: FirstPageCache<RecipeListItemDto>,
    private readonly copies?: RecipeCopyStore,
  ) {}

  async listActiveRecipes(filters?: RecipeFilters): Promise<Result<Page<RecipeSummaryEntity>, Failure>> {
    const params = toRecipeListQuery(filters);
    const fetch = () => this.http.get<PageDto<RecipeListItemDto>>(ApiRoutes.recipes.root, { params });
    const isFirstPage = (filters?.page ?? ValueConstants.one) === ValueConstants.one;
    // Unreachable, not refusing: open on the recipes shown last time rather than an error.
    const result = await (this.feedCache?.readThrough(JSON.stringify(params), isFirstPage, fetch) ?? fetch());
    return result.ok ? toRecipePage(result.value) : result;
  }

  async listTrendingRecipes(limit?: number): Promise<Result<RecipeSummaryEntity[], Failure>> {
    const result = await this.http.get<PageDto<RecipeListItemDto>>(ApiRoutes.recipes.trending, { params: { limit: limit ?? TRENDING_RECIPES_LIMIT } });
    if (!result.ok) {
      return result;
    }
    return mapRecipeSummaries(result.value.items);
  }

  async listMyRecipes(page?: number, search?: string): Promise<Result<Page<RecipeSummaryEntity>, Failure>> {
    const result = await this.http.get<PageDto<RecipeListItemDto>>(ApiRoutes.me.recipes, { params: toPageQuery({ page, pageSize: MY_RECIPES_PAGE_SIZE, search }) });
    if (!result.ok) {
      return result;
    }
    return toRecipePage(result.value);
  }

  async getRecipe(id: string, isView: boolean = true): Promise<Result<RecipeDetail, Failure>> {
    const result = await this.fetchRecipe(id, isView);
    if (!result.ok) {
      return result;
    }
    const recipe = this.mapRecipe(result.value);
    if (!recipe.ok) return recipe;
    const { likedByMe, myNote } = result.value;
    return ok({ recipe: recipe.value, likedByMe: likedByMe ?? false, ...(myNote !== undefined ? { myNote } : {}) });
  }

  async keepOffline(ids: readonly string[]): Promise<void> {
    const isSession = this.copies?.sameSession();
    this.keeping = this.keeping.then(async () => {
      for (const id of (await this.copies?.missing(ids)) ?? []) {
        if (isSession?.() !== true) return;
        const language = this.copies?.language();
        const result = await this.http.get<RecipeDto>(ApiRoutes.recipes.byId(id), { params: AHEAD_QUERY });
        if (result.ok) await this.copies?.save(result.value, isSession, language);
        // One recipe gone is not a reason to skip the rest; anything else is a reason to stop asking.
        else if (!(result.failure instanceof NotFoundFailure)) return;
      }
    });
    return this.keeping;
  }

  async createRecipe(
    input: CreateRecipeInput,
    onProgress?: CreateRecipeProgressCallback,
  ): Promise<Result<RecipeEntity, Failure>> {
    const formData = await buildCreateRecipeFormData(input);
    const result = await this.http.uploadMultipart<RecipeDto>(
      ApiRoutes.recipes.withMedia,
      formData,
      onProgress ? (event) => onProgress(event.loaded, event.total) : undefined,
    );
    if (!result.ok) {
      return result;
    }
    return this.mapRecipe(result.value);
  }

  /**
   * Adds one photo to a recipe that is already published.
   *
   * Multipart under the field name the backend's Multer expects, through the
   * same XHR path the avatar upload uses — axios's adapter mis-detects RN's
   * FormData and sends `"{}"`, which surfaces as "Network error" and nothing
   * more.
   *
   * The backend looks at the photo before it stores it, so a failure here can
   * be about the PICTURE rather than about the request: the screen reads the
   * message key and says which.
   */
  async addRecipePhoto(
    recipeId: string,
    fileUri: string,
    fileName: string,
    mimeType: string,
  ): Promise<Result<MediaItem, Failure>> {
    const formData = new FormData();
    await appendFilePart(formData, RECIPE_PHOTO_FIELD, { uri: fileUri, fileName, mimeType });

    const result = await this.http.uploadMultipart<MediaDto>(
      ApiRoutes.recipes.media(recipeId),
      formData,
    );
    if (!result.ok) return result;

    return ok({ id: result.value.id, type: result.value.type, url: result.value.url });
  }

  /**
   * Reads photos of a recipe's pages, or a PDF, into a draft.
   *
   * The XHR multipart path, like every upload here, on its own 70 s budget:
   * the reading itself takes 10-30 s and the backend stops at 60.
   */
  async importRecipeFromFiles(batch: ImportFileBatch, note: string | null): Promise<Result<FileImportReceipt, Failure>> {
    const formData = await buildImportFileFormData(batch, note);
    const result = await this.http.uploadMultipart<FileImportResponseDto>(
      ApiRoutes.recipes.importFile,
      formData,
      undefined,
      FILE_IMPORT_TIMEOUT_MS,
    );
    if (!result.ok) return result;

    return ok({ draftId: result.value.draftId });
  }

  async removeRecipePhoto(recipeId: string, mediaId: string): Promise<Result<void, Failure>> {
    const result = await this.http.delete<unknown>(ApiRoutes.recipes.mediaItem(recipeId, mediaId));
    if (!result.ok) return result;

    return ok(undefined);
  }

  async removeRecipeCover(recipeId: string): Promise<Result<CoverRemoval, Failure>> {
    const result = await this.http.delete<CoverRemovalDto>(ApiRoutes.recipes.cover(recipeId));
    if (!result.ok) return result;

    return ok({ image: result.value.image, removedMediaIds: result.value.removedMediaIds });
  }

  async updateRecipe(id: string, input: EditRecipeInput): Promise<Result<RecipeEntity, Failure>> {
    const result = await this.http.patch<RecipeDto>(ApiRoutes.recipes.byId(id), toEditRecipeRequest(input));
    if (!result.ok) return result;

    return this.mapRecipe(result.value);
  }

  publishRecipe(id: string): Promise<Result<PublishOutcome, Failure>> {
    return this.postOutcome(ApiRoutes.recipes.publish(id));
  }

  unpublishRecipe(id: string): Promise<Result<PublishOutcome, Failure>> {
    return this.postOutcome(ApiRoutes.recipes.unpublish(id));
  }

  async saveRecipeNote(recipeId: string, note: RecipeNoteText): Promise<Result<void, Failure>> {
    const result = await this.http.put<unknown>(ApiRoutes.recipes.note(recipeId), { text: note.value } satisfies RecipeNoteRequestDto);
    if (!result.ok) return result;
    void this.copies?.annotate(recipeId, note.value);
    return ok(undefined);
  }

  async deleteRecipeNote(recipeId: string): Promise<Result<void, Failure>> {
    const result = await this.http.delete<unknown>(ApiRoutes.recipes.note(recipeId));
    if (!result.ok) return result;
    void this.copies?.annotate(recipeId, null);
    return ok(undefined);
  }

  async deleteRecipe(id: string): Promise<Result<void, Failure>> {
    const result = await this.http.delete<unknown>(ApiRoutes.recipes.byId(id));
    if (!result.ok) {
      return result;
    }
    void this.copies?.drop(id);
    return ok(undefined);
  }

  // Locale rides Accept-Language (AxiosHttpClient), not the body.
  async generateRecipe(prompt: string): Promise<Result<RecipeEntity, Failure>> {
    const result = await this.http.post<RecipeDto>(ApiRoutes.recipes.generate, { prompt } satisfies GenerateRecipeRequestDto, { timeout: AI_REQUEST_TIMEOUT_MS });
    if (!result.ok) {
      return result;
    }
    return this.mapRecipe(result.value);
  }

  async enqueueInstagramImport(url: string): Promise<Result<ImportJob, Failure>> {
    const result = await this.http.post<ImportJobDto>(
      ApiRoutes.recipes.importJobs,
      { url } satisfies ImportRecipeRequestDto,
    );
    if (!result.ok) {
      return result;
    }
    return toImportJob(result.value);
  }

  async getImportJob(id: string): Promise<Result<ImportJob, Failure>> {
    const result = await this.http.get<ImportJobDto>(ApiRoutes.recipes.importJob(id));
    if (!result.ok) {
      return result;
    }
    return toImportJob(result.value);
  }

  // Preview only, wrapped with the AI summary/suggestion.
  async refineRecipe(
    currentRecipe: DraftRecipeSnapshot,
    instruction: string,
    history: readonly ChatMessage[],
  ): Promise<Result<RefinedRecipe, Failure>> {
    const result = await this.http.post<RefineRecipeResponseDto>(ApiRoutes.recipes.refine, { currentRecipe, instruction, history } satisfies RefineRecipeRequestDto, { timeout: AI_REQUEST_TIMEOUT_MS });
    if (!result.ok) {
      return result;
    }
    const mapped = this.mapRecipe(result.value);
    if (!mapped.ok) {
      return mapped;
    }
    return ok({
      recipe: mapped.value,
      summary: result.value.summary,
      suggestion: result.value.suggestion,
    });
  }

  /** The recipe from the API, or this device's copy when the API cannot be reached. */
  private async fetchRecipe(id: string, isView: boolean): Promise<Result<RecipeDto, Failure>> {
    const isSession = this.copies?.sameSession();
    const language = this.copies?.language();
    const result = await this.http.get<RecipeDto>(ApiRoutes.recipes.byId(id), isView ? undefined : { params: AHEAD_QUERY });
    if (result.ok) {
      void this.copies?.save(result.value, isSession, language);
      return result;
    }
    // Deleted or made private since: the copy must not bring it back.
    if (result.failure instanceof NotFoundFailure) void this.copies?.drop(id);
    if (!isUnreachableFailure(result.failure)) return result;
    const copy = (await this.copies?.find(id)) ?? null;
    return copy === null ? result : ok(copy);
  }

  private async postOutcome(url: string): Promise<Result<PublishOutcome, Failure>> {
    const result = await this.http.post<PublishOutcomeDto>(url);
    if (!result.ok) return result;

    return ok({ isPublished: result.value.isPublished, moderationStatus: result.value.moderationStatus });
  }

  private mapRecipe(dto: RecipeDto): Result<RecipeEntity, Failure> {
    const mapped = toRecipe(dto);
    if (!mapped.ok) {
      return fail(mapped.failure);
    }
    return ok(mapped.value);
  }
}
