import type { GamesCatalogStatus } from '@application/games/games-catalog-status';

/** The catalogue could not be fetched and none was in hand: the hub offers a retry. */
export interface GamesCatalogFailed {
  status: typeof GamesCatalogStatus.Failed;
}
