import type { Result } from '@core/result/result';
import { ok, fail } from '@core/result/result-helpers';
import type { Failure } from '@core/failure';
import type { GameCatalogItem } from '@domain/games/game-catalog-item';
import type { GameCatalogRepositoryInterface } from '@domain/games/game-catalog-repository-interface';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import { ApiRoutes } from '@infrastructure/constants/api/api-routes';
import type { GameCatalogDto } from '@infrastructure/games/dtos/game-catalog-dto';
import type { GameCatalogItemDto } from '@infrastructure/games/dtos/game-catalog-item-dto';
import { toGameCatalogItem } from '@infrastructure/games/game-catalog-mapper';

/**
 * The games catalogue on the backend (`GET /games`).
 *
 * @remarks
 * - **A malformed row is dropped**, never the whole list: one bad game cannot hide the others.
 */
export class GameCatalogRepository implements GameCatalogRepositoryInterface {
  constructor(private readonly http: AxiosHttpClient) {}

  async list(): Promise<Result<readonly GameCatalogItem[], Failure>> {
    const result = await this.http.get<GameCatalogDto>(ApiRoutes.games.catalog);
    if (!result.ok) return fail(result.failure);
    const rows: readonly GameCatalogItemDto[] = Array.isArray(result.value.games) ? result.value.games : [];
    const games: GameCatalogItem[] = [];
    for (const row of rows) {
      const item = toGameCatalogItem(row);
      if (item.ok) games.push(item.value);
    }
    return ok(games);
  }
}
