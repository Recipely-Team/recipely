import { useStore } from 'zustand';
import { dietProfileOf } from '@application/diet/diet-profile-of';
import { dietStore } from '@application/diet/diet-store';
import type { DietProfile } from '@domain/diet/diet-profile';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';

/** How the person using the app eats, signed in or not. */
export const useDietProfile = (): DietProfile => {
  const userId = useSignedInUserId();
  return useStore(dietStore, (s) => dietProfileOf(s.byPerson, userId));
};
