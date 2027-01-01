import { useEffect, useEffectEvent } from 'react';
import { useStore } from 'zustand';
import type { PhotoPickPurposeType } from '@presentation/base/photo-pick/photo-pick-purpose';
import type { RecoveredPhotos } from '@presentation/base/photo-pick/recovered-photos';
import { recoveredPhotosStore } from '@presentation/base/photo-pick/recovered-photos-store';

/**
 * Gives a screen the photos that were picked for it before Android closed the app.
 *
 * @remarks
 * - **The screen treats them like a fresh pick**: `onPhotos` is the same path a
 *   photo takes when nothing went wrong.
 * - **`isReady` holds them back** until the screen can take them, for instance
 *   while a draft is still loading.
 */
export const useRecoveredPhotos = (
  purpose: PhotoPickPurposeType,
  subjectId: string | null,
  onPhotos: (recovered: RecoveredPhotos) => void,
  isReady = true,
): void => {
  const waiting = useStore(recoveredPhotosStore, (s) => s.waiting);
  const take = useEffectEvent(() => {
    const recovered = recoveredPhotosStore.getState().take(purpose, subjectId);
    if (recovered !== null) onPhotos(recovered);
  });
  useEffect(() => {
    if (waiting !== null && isReady) take();
  }, [waiting, isReady, purpose, subjectId]);
};
