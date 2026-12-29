import type { DietProfile } from '@domain/diet/diet-profile';

export interface DietStore {
  /** What each person using this device chose, by user id; a signed-out person's is under `GUEST_DIET_KEY`. */
  byPerson: Readonly<Record<string, DietProfile>>;
  /** Reads the choices from the device once; later calls share the first read. */
  hydrate: () => Promise<void>;
  save: (userId: string | null, profile: DietProfile) => Promise<void>;
  /** Drops one account's choices, when the account is deleted. */
  forget: (userId: string) => Promise<void>;
}
