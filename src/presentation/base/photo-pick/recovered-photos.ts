import type { PhotoPickNote } from '@presentation/base/photo-pick/photo-pick-note';
import type { PickedPhoto } from '@presentation/base/photo-pick/picked-photo';

/**
 * A photo pick that Android interrupted: what it was for, and the photos that
 * could be saved. None when the gallery's answer was lost or the user cancelled;
 * the screen still reopens with what it held.
 */
export interface RecoveredPhotos {
  note: PhotoPickNote;
  photos: readonly PickedPhoto[];
}
