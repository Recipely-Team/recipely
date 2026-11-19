import type { GameCatalogItemDto } from '@infrastructure/games/dtos/game-catalog-item-dto';

/** `GET /games` response. */
export interface GameCatalogDto {
  games?: readonly GameCatalogItemDto[];
}
