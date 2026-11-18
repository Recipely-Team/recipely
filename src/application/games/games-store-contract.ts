import type { GamesAvailabilityType } from '@application/games/games-availability';

export interface GamesStore {
  /** The `games` flag as resolved for this session; entry points render nothing until it is `On`. */
  availability: GamesAvailabilityType;
  /** Resolves the flag once; later calls are free. */
  checkAvailability: () => Promise<void>;
}
