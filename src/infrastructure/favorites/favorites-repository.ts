import type { FirstPageCache } from '@infrastructure/network/paging/first-page-cache';
import { FIRST_PAGE } from '@domain/common/first-page';
import type { Page } from '@domain/common/page';
import { toRecipePage } from '@infrastructure/recipes/to-recipe-page';
import { fail, ok } from '@core/result/result-helpers';
import { toPageQuery } from '@infrastructure/network/paging/to-page-query';
import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import type { FavoritesRepositoryInterface } from '@domain/favorites/favorites-repository-interface';
import { ApiRoutes } from '@infrastructure/constants/api/api-routes';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { FAVORITES_PAGE_SIZE } from '@infrastructure/constants/api/api-paging';
import type { PageDto } from '@infrastructure/network/paging/page-dto';
import type { RecipeListItemDto } from '@infrastructure/recipes/dtos/recipe-list-item-dto';
import { ValueConstants } from '@core/constants';

/**
 * Implements `FavoritesRepositoryInterface` against the Recipely backend. Persists
 * favorite additions and removals per recipe and loads the user's saved
 * recipes as list rows — ids alone would leave the saved grid dependent on
 * some other screen having already loaded the same recipes.
 */
export class FavoritesRepository implements FavoritesRepositoryInterface {
  constructor(
    private readonly http: AxiosHttpClient,
    private readonly firstPageCache?: FirstPageCache<RecipeListItemDto>,
  ) {}

  async addFavorite(recipeId: string): Promise<Result<void, Failure>> {
    const result = await this.http.post(ApiRoutes.recipes.favorite(recipeId), undefined);

    if (!result.ok) {
      return fail(result.failure);
    }

    return ok(void ValueConstants.zero);
  }

  async removeFavorite(recipeId: string): Promise<Result<void, Failure>> {
    const result = await this.http.delete(ApiRoutes.recipes.favorite(recipeId));

    if (!result.ok) {
      return fail(result.failure);
    }

    return ok(void ValueConstants.zero);
  }

  async listFavorites(page?: number, search?: string): Promise<Result<Page<RecipeSummaryEntity>, Failure>> {
    const fetched = await this.http.get<PageDto<RecipeListItemDto>>(ApiRoutes.me.favorites, {
      params: toPageQuery({ page, pageSize: FAVORITES_PAGE_SIZE, search }),
    });
    // The stored first page is the whole list's; a search neither reads nor replaces it.
    if (search !== undefined) return fetched.ok ? toRecipePage(fetched.value) : fetched;
    const result = (await this.firstPageCache?.readThrough(String(FAVORITES_PAGE_SIZE), (page ?? FIRST_PAGE) === FIRST_PAGE, fetched)) ?? fetched;

    if (!result.ok) return fail(result.failure);

    return toRecipePage(result.value);
  }
}
