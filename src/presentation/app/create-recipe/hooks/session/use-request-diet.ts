import { useState } from 'react';
import { dietProfileOf } from '@application/diet/diet-profile-of';
import { dietStore } from '@application/diet/diet-store';
import type { DietProfile } from '@domain/diet/diet-profile';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';

interface RequestDiet {
  isLeftOut: boolean;
  toggle: () => void;
  /** The diet to send with a request made now; `undefined` when there is none or the person took it out. */
  read: () => Promise<DietProfile | undefined>;
}

/** Whether the person's diet goes with the AI request they are writing, and the diet itself when it is sent. */
export const useRequestDiet = (): RequestDiet => {
  const userId = useSignedInUserId();
  const [isLeftOut, setLeftOut] = useState(false);
  return {
    isLeftOut,
    toggle: () => setLeftOut((isOut) => !isOut),
    read: async () => {
      if (isLeftOut) return undefined;
      // A request that goes out before the choices are read would leave an allergy behind.
      await dietStore.getState().hydrate();
      const profile = dietProfileOf(dietStore.getState().byPerson, userId);
      return profile.isEmpty() ? undefined : profile;
    },
  };
};
