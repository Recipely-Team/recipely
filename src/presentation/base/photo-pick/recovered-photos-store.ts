import { createStore } from 'zustand/vanilla';
import type { RecoveredPhotosStore } from '@presentation/base/photo-pick/recovered-photos-store-contract';

/**
 * The photos a restart brought back, waiting for their screen.
 *
 * @remarks
 * - **Taken once.** Two mounted screens can ask for the same photo (the profile
 *   and its editor); the first one gets it, so nothing is uploaded twice.
 * - **Never given to another recipe**: the subject has to match.
 */
export const recoveredPhotosStore = createStore<RecoveredPhotosStore>((set, get) => ({
  waiting: null,
  put: (recovered) => set({ waiting: recovered }),
  take: (purpose, subjectId) => {
    const { waiting } = get();
    if (waiting === null || waiting.note.purpose !== purpose || waiting.note.subjectId !== subjectId) return null;
    set({ waiting: null });
    return waiting;
  },
  clear: () => set({ waiting: null }),
}));
