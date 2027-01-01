import { Chars, isFiniteNumber, isList, isNonEmptyString, isRecord, isString } from '@shared-kernel/core';
import { MealSlot } from '@domain/diary/meal-slot';
import { PreferenceSlot } from '@domain/storage/preference-slot';
import { getPreferenceStore } from '@application/storage/get-preference-store';
import { PickSource } from '@presentation/base/utils/pick-source';
import type { PhotoPickNote } from '@presentation/base/photo-pick/photo-pick-note';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';

const parseMeal = (stored: unknown): PhotoPickNote['meal'] => {
  if (!isRecord(stored) || !isNonEmptyString(stored['date'])) return null;
  const slot = Object.values(MealSlot).find((known) => known === stored['slot']);
  return slot === undefined ? null : { date: stored['date'], slot };
};

const parse = (raw: string): PhotoPickNote | null => {
  let stored: unknown;
  try {
    stored = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(stored)) return null;
  const { route, openedAt, subjectId, keptUris, text, meal } = stored;
  const purpose = Object.values(PhotoPickPurpose).find((known) => known === stored['purpose']);
  const source = Object.values(PickSource).find((known) => known === stored['source']);
  if (purpose === undefined || source === undefined || !isNonEmptyString(route) || !isFiniteNumber(openedAt)) return null;
  return {
    purpose,
    source,
    openedAt,
    route,
    subjectId: isString(subjectId) ? subjectId : null,
    keptUris: isList(keptUris) ? keptUris.filter(isString) : [],
    text: isString(text) ? text : Chars.empty,
    meal: parseMeal(meal),
  };
};

/**
 * The one saved note of the photo pick in progress.
 *
 * @remarks
 * - **Saved on the device, not in memory**: memory is what Android takes away.
 * - **Taking it clears it**, so a note is acted on once and never belongs to a
 *   later pick.
 * - **An unreadable note is no note**: it came from another app version.
 */
export const PhotoPickNotes = {
  save: async (note: PhotoPickNote): Promise<void> => {
    await getPreferenceStore().set(PreferenceSlot.PhotoPickNote, JSON.stringify(note));
  },
  clear: async (): Promise<void> => {
    await getPreferenceStore().set(PreferenceSlot.PhotoPickNote, Chars.empty);
  },
  take: async (): Promise<PhotoPickNote | null> => {
    const read = await getPreferenceStore().get(PreferenceSlot.PhotoPickNote);
    if (!read.ok || !isNonEmptyString(read.value)) return null;
    await PhotoPickNotes.clear();
    return parse(read.value);
  },
} as const;
