import type { GamesCatalogLoading } from '@application/games/states/games-catalog-loading';
import type { GamesCatalogLoaded } from '@application/games/states/games-catalog-loaded';
import type { GamesCatalogFailed } from '@application/games/states/games-catalog-failed';

export type GamesCatalogState = GamesCatalogLoading | GamesCatalogLoaded | GamesCatalogFailed;
