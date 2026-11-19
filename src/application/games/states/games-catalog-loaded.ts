import type { GameCatalogItem } from '@domain/games/game-catalog-item';
import type { GamesCatalogStatus } from '@application/games/games-catalog-status';

/** The live games, in hub order. Kept when a later refresh fails. */
export interface GamesCatalogLoaded {
  status: typeof GamesCatalogStatus.Loaded;
  games: readonly GameCatalogItem[];
}
