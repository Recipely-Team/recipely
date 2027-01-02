import type { MealSlotType } from '@domain/diary/meal-slot';
import type { PickSource } from '@presentation/base/utils/pick-source';
import type { PhotoPickPurposeType } from '@presentation/base/photo-pick/photo-pick-purpose';

/**
 * What the app writes down before it opens the camera or gallery, so a pick
 * that outlives the app can be finished after a restart.
 *
 * @remarks
 * - **Everything the screen would have had in memory** and cannot rebuild: the
 *   photos already picked, and the text typed beside them.
 * - **`subjectId` is what the photo belongs to** (a recipe or a draft). Only a screen showing that same thing may take the photo.
 */
export interface PhotoPickNote {
  purpose: PhotoPickPurposeType;
  source: PickSource;
  /** When the picker opened (epoch ms): an older file in the camera's folder belongs to an earlier pick. */
  openedAt: number;
  /** The screen to reopen. */
  route: string;
  subjectId: string | null;
  /** Local files picked earlier on the same screen, in order. */
  keptUris: readonly string[];
  /** The text typed beside the photos. */
  text: string;
  /** The diary day and meal a food photo was being logged to. */
  meal: { date: string; slot: MealSlotType } | null;
}
