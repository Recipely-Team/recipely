import type { GamesAvailabilityType } from '@application/games/games-availability';
import type { GameLaunch } from '@application/games/game-launch';
import type { GamesCatalogState } from '@application/games/games-catalog-state';

export interface GamesStore {
  /** The `games` flag as resolved for this session; entry points render nothing until it is `On`. */
  availability: GamesAvailabilityType;
  /** The live games from the server's catalogue; the hub and the player read it. */
  catalog: GamesCatalogState;
  /** Resolves the flag once; later calls are free. */
  checkAvailability: () => Promise<void>;
  /** Fetches the catalogue (each hub visit); a failed refresh keeps the games already in hand. */
  loadCatalog: () => Promise<void>;
  /** What a game opens with: a Recipely token when signed in, and this device's guest id. */
  prepareLaunch: (gameId: string, isSignedIn: boolean) => Promise<GameLaunch>;
}
