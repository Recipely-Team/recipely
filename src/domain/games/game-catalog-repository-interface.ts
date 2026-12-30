import type { Failure, Result } from '@shared-kernel/core';
import type { GameCatalogItem } from '@domain/games/game-catalog-item';

/** The live games, in hub order, from Recipely's server. */
export interface GameCatalogRepositoryInterface {
  list(): Promise<Result<readonly GameCatalogItem[], Failure>>;
}
