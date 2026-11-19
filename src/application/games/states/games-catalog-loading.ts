import type { GamesCatalogStatus } from '@application/games/games-catalog-status';

/** The first fetch is on its way; nothing to list yet. */
export interface GamesCatalogLoading {
  status: typeof GamesCatalogStatus.Loading;
}
