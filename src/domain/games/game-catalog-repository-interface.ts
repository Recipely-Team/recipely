import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { GameCatalogItem } from '@domain/games/game-catalog-item';

/** The live games, in hub order, from Recipely's server. */
export interface GameCatalogRepositoryInterface {
  list(): Promise<Result<readonly GameCatalogItem[], Failure>>;
}
