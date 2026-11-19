import type { GamesAvailabilityType } from '@application/games/games-availability';
import type { GameLaunch } from '@application/games/game-launch';

export interface GamesStore {
  /** The `games` flag as resolved for this session; entry points render nothing until it is `On`. */
  availability: GamesAvailabilityType;
  /** Resolves the flag once; later calls are free. */
  checkAvailability: () => Promise<void>;
  /** What a game opens with: a Recipely token when signed in, and this device's guest id. */
  prepareLaunch: (gameId: string, isSignedIn: boolean) => Promise<GameLaunch>;
}
