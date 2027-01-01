import { Chars } from '@shared-kernel/core';
import type { PhotoPickNote } from '@presentation/base/photo-pick/photo-pick-note';
import type { PickedPhoto } from '@presentation/base/photo-pick/picked-photo';
import { recoveredPhotosStore } from '@presentation/base/photo-pick/recovered-photos-store';
import { PickSource } from '@presentation/base/utils/pick-source';

const SHOT: PickedPhoto = { uri: 'file:///back.jpg', width: 40, height: 30 };

/** A restart that found the photo of an interrupted pick: what `useLostPhotoRecovery` leaves for the screen. */
export const bringPhotoBack = (
  note: Pick<PhotoPickNote, 'purpose'> & Partial<PhotoPickNote>,
  photos: readonly PickedPhoto[] = [SHOT],
): void =>
  recoveredPhotosStore.getState().put({
    note: { source: PickSource.Camera, openedAt: 1, route: Chars.slash, subjectId: null, keptUris: [], text: Chars.empty, meal: null, ...note },
    photos,
  });
