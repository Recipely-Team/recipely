import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import { ok } from '@core/result/result-helpers';
import type { Page } from '@domain/common/page';
import type { CollectionChoice } from '@domain/collections/collection-choice';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import type { CollectionName } from '@domain/collections/collection-name';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { ApiRoutes } from '@infrastructure/constants/api/api-routes';
import type { CollectionDto } from '@infrastructure/collections/dtos/collection-dto';
import { toCollection, toCollectionChoice } from '@infrastructure/collections/to-collection';
import { toCollectionNameRequest, toCollectionsQuery } from '@infrastructure/collections/to-collection-requests';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import type { PageDto } from '@infrastructure/network/paging/page-dto';
import { toPage } from '@infrastructure/network/paging/to-page';
import { toPageQuery } from '@infrastructure/network/paging/to-page-query';
import type { RecipeListItemDto } from '@infrastructure/recipes/dtos/recipe-list-item-dto';
import { toRecipePage } from '@infrastructure/recipes/to-recipe-page';

/** `/me/collections` over HTTP. */
export class CollectionRepository implements CollectionRepositoryInterface {
  constructor(private readonly http: AxiosHttpClient) {}

  async list(page: number, pageSize: number): Promise<Result<Page<CollectionEntity>, Failure>> {
    const result = await this.http.get<PageDto<CollectionDto>>(ApiRoutes.collections.root, { params: toCollectionsQuery({ page, pageSize }) });
    return result.ok ? ok(toPage(result.value, toCollection)) : result;
  }

  async listChoices(recipeId: string, page: number, pageSize: number): Promise<Result<Page<CollectionChoice>, Failure>> {
    const result = await this.http.get<PageDto<CollectionDto>>(ApiRoutes.collections.root, { params: toCollectionsQuery({ page, pageSize, recipeId }) });
    return result.ok ? ok(toPage(result.value, toCollectionChoice)) : result;
  }

  async get(collectionId: string): Promise<Result<CollectionEntity, Failure>> {
    const result = await this.http.get<CollectionDto>(ApiRoutes.collections.one(collectionId));
    return result.ok ? toCollection(result.value) : result;
  }

  async create(name: CollectionName): Promise<Result<CollectionEntity, Failure>> {
    const result = await this.http.post<CollectionDto>(ApiRoutes.collections.root, toCollectionNameRequest(name));
    return result.ok ? toCollection(result.value) : result;
  }

  async rename(collectionId: string, name: CollectionName): Promise<Result<CollectionEntity, Failure>> {
    const result = await this.http.patch<CollectionDto>(ApiRoutes.collections.one(collectionId), toCollectionNameRequest(name));
    return result.ok ? toCollection(result.value) : result;
  }

  async delete(collectionId: string): Promise<Result<void, Failure>> {
    const result = await this.http.delete<unknown>(ApiRoutes.collections.one(collectionId));
    return result.ok ? ok(undefined) : result;
  }

  async addRecipe(collectionId: string, recipeId: string): Promise<Result<void, Failure>> {
    const result = await this.http.put<unknown>(ApiRoutes.collections.recipe(collectionId, recipeId));
    return result.ok ? ok(undefined) : result;
  }

  async removeRecipe(collectionId: string, recipeId: string): Promise<Result<void, Failure>> {
    const result = await this.http.delete<unknown>(ApiRoutes.collections.recipe(collectionId, recipeId));
    return result.ok ? ok(undefined) : result;
  }

  async listRecipes(collectionId: string, page: number, pageSize: number, search?: string): Promise<Result<Page<RecipeSummaryEntity>, Failure>> {
    const result = await this.http.get<PageDto<RecipeListItemDto>>(ApiRoutes.collections.recipes(collectionId), { params: toPageQuery({ page, pageSize, search }) });
    return result.ok ? toRecipePage(result.value) : result;
  }
}
