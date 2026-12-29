import { createStore } from 'zustand/vanilla';
import { isObject } from '@core/guards/type-guards';
import { DietProfile } from '@domain/diet/diet-profile';
import { PreferenceSlot } from '@domain/storage/preference-slot';
import { getPreferenceStore } from '@application/storage/get-preference-store';
import type { DietStore } from '@application/diet/diet-store-contract';
import { GUEST_DIET_KEY } from '@application/diet/diet-profile-of';

/** Everybody's choices, or null when the storage could not be read. */
const readProfiles = async (): Promise<Record<string, DietProfile> | null> => {
  const read = await getPreferenceStore().get(PreferenceSlot.Diets);
  if (!read.ok) return null;
  if (read.value === null) return {};
  try {
    const stored: unknown = JSON.parse(read.value);
    return isObject(stored) ? Object.fromEntries(Object.entries(stored).map(([person, profile]) => [person, DietProfile.restore(profile)])) : {};
  } catch {
    return {};
  }
};

const writeProfiles = async (byPerson: Readonly<Record<string, DietProfile>>): Promise<void> => {
  const stored = Object.fromEntries(Object.entries(byPerson).map(([person, profile]) => [person, profile.value]));
  await getPreferenceStore().set(PreferenceSlot.Diets, JSON.stringify(stored));
};

/**
 * How each person using this device eats.
 *
 * @remarks
 * - **It stays on the device.** What somebody is allergic to is health data: no request carries it
 *   except an AI recipe the person asks for, and there they can leave it out.
 * - **Kept through sign-out**, under the account's id, so the next person does not see it and the
 *   same person finds it again; deleting the account deletes it.
 * - **Module-scoped like `timerStore`**: device state, resolved lazily through the preference port.
 */
export const dietStore = createStore<DietStore>((set, get) => {
  let reading: Promise<void> | null = null;
  const hydrate = (): Promise<void> => {
    reading ??= readProfiles().then((byPerson) => {
      if (byPerson !== null) return set({ byPerson });
      // Not "no diet": the storage did not answer, so the next reader asks again.
      reading = null;
    });
    return reading;
  };
  return {
    byPerson: {},
    hydrate,
    save: async (userId, profile) => {
      await hydrate();
      set({ byPerson: { ...get().byPerson, [userId ?? GUEST_DIET_KEY]: profile } });
      await writeProfiles(get().byPerson);
    },
    forget: async (userId) => {
      await hydrate();
      const { [userId]: _gone, ...rest } = get().byPerson;
      set({ byPerson: rest });
      await writeProfiles(rest);
    },
  };
});
