import { createStore, type StoreApi } from 'zustand/vanilla';
import type { GameCatalogItem } from '@domain/games/game-catalog-item';
import { GamesAvailability, type GamesAvailabilityType } from '@application/games/games-availability';
import { GamesCatalogStatus } from '@application/games/games-catalog-status';
import type { GamesStore } from '@application/games/games-store-contract';

/**
 * A games store that never calls the backend — the render harness's default is `Off` (entry points
 * render nothing). Tests of the hub pass `On` and the catalogue they want listed.
 */
export const gamesStoreOf = (availability: GamesAvailabilityType = GamesAvailability.Off, games: readonly GameCatalogItem[] = []): StoreApi<GamesStore> =>
  createStore<GamesStore>(() => ({
    availability,
    catalog: { status: GamesCatalogStatus.Loaded, games },
    checkAvailability: async () => undefined,
    loadCatalog: async () => undefined,
    prepareLaunch: async () => ({ token: null, guestId: 'guest-test' }),
  }));
