import { DietProfile } from '@domain/diet/diet-profile';

/** The key a signed-out person's choices are kept under. */
export const GUEST_DIET_KEY = 'guest';

/** This person's choices; someone who has just signed in starts from what they chose as a guest. */
export const dietProfileOf = (byPerson: Readonly<Record<string, DietProfile>>, userId: string | null): DietProfile =>
  (userId === null ? undefined : byPerson[userId]) ?? byPerson[GUEST_DIET_KEY] ?? DietProfile.empty;
