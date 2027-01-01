import type { Failure, KeyValueStore, Result } from '@shared-kernel/core';
import type { PreferenceStoreInterface } from '@domain/storage/preference-store-interface';
import { PreferenceSlot, type PreferenceSlotType } from '@domain/storage/preference-slot';
import {
  LANGUAGE_STORAGE_KEY,
  GAME_GUEST_ID_STORAGE_KEY,
  DIETS_STORAGE_KEY,
  PHOTO_PICK_NOTE_STORAGE_KEY,
  ONBOARDING_SEEN_STORAGE_KEY,
  FIRST_OPEN_AT_STORAGE_KEY,
  UPDATE_SNOOZED_UNTIL_STORAGE_KEY,
  REMINDERS_CHOICE_STORAGE_KEY,
  TIMERS_STORAGE_KEY,
} from '@infrastructure/constants/storage';

/** Slot → persisted key. Changing a key here silently resets that setting for every user. */
const KEY_BY_SLOT: Record<PreferenceSlotType, string> = {
  [PreferenceSlot.Timers]: TIMERS_STORAGE_KEY,
  [PreferenceSlot.Language]: LANGUAGE_STORAGE_KEY,
  [PreferenceSlot.GameGuestId]: GAME_GUEST_ID_STORAGE_KEY,
  [PreferenceSlot.Diets]: DIETS_STORAGE_KEY,
  [PreferenceSlot.PhotoPickNote]: PHOTO_PICK_NOTE_STORAGE_KEY,
  [PreferenceSlot.OnboardingSeen]: ONBOARDING_SEEN_STORAGE_KEY,
  [PreferenceSlot.RemindersChoice]: REMINDERS_CHOICE_STORAGE_KEY,
  [PreferenceSlot.FirstOpenAt]: FIRST_OPEN_AT_STORAGE_KEY,
  [PreferenceSlot.UpdateSnoozedUntil]: UPDATE_SNOOZED_UNTIL_STORAGE_KEY,
};

/**
 * **Preference store adapter** — {@link PreferenceStoreInterface} over the platform key-value store.
 *
 * @remarks
 * - **Platforms:** wraps `KeyValueStore`, whose `kv-store` pair already splits native/web.
 */
export class PreferenceStore implements PreferenceStoreInterface {
  constructor(private readonly kv: KeyValueStore) {}

  get(slot: PreferenceSlotType): Promise<Result<string | null, Failure>> {
    return this.kv.read(KEY_BY_SLOT[slot]);
  }

  set(slot: PreferenceSlotType, value: string): Promise<Result<void, Failure>> {
    return this.kv.write(KEY_BY_SLOT[slot], value);
  }
}
