import { createStore } from 'zustand/vanilla';
import type { CookingSessionStore } from '@application/recipes/cooking/cooking-session-store-contract';

/**
 * Where the cook is, for everything outside the cooking screen: the lock-screen card, and a tap on it.
 *
 * @remarks
 * - **A singleton like `timerStore`**: a link is resolved before React, and has to know whether the recipe is open.
 */
export const cookingSessionStore = createStore<CookingSessionStore>((set, get) => ({
  session: null,

  show: (session) => set({ session }),

  moveTo: (recipeId, stepIndex) => {
    const { session } = get();
    if (session?.recipeId !== recipeId || session.stepIndex === stepIndex) return;
    set({ session: { ...session, stepIndex } });
  },

  close: (recipeId) => {
    if (get().session?.recipeId === recipeId) set({ session: null });
  },

  clear: () => set({ session: null }),
}));
