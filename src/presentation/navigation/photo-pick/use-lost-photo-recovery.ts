import { useEffect, useRef } from 'react';
import { type Href, useRouter } from 'expo-router';
import { useStore } from 'zustand';
import { Numbers } from '@shared-kernel/core';
import { StoreStatus } from '@application/store/store-status';
import { isAndroid } from '@infrastructure/constants/platform';
import { useStores } from '@presentation/bootstrap/use-stores';
import { PhotoPickFeedback } from '@presentation/base/feedback/photo-pick-feedback';
import { PhotoPickNotes } from '@presentation/base/photo-pick/photo-pick-notes';
import { recoveredPhotosStore } from '@presentation/base/photo-pick/recovered-photos-store';
import { takeLostPhotos } from '@presentation/base/photo-pick/take-lost-photos';

/**
 * Finishes a photo pick that Android interrupted by closing the app.
 *
 * @remarks
 * - **Once per start, when the session is known.** It reopens the screen the
 *   photo was for, and that screen takes the photo (`useRecoveredPhotos`).
 * - **The screen reopens even without a photo**, with what was on it, and says
 *   the photo can be picked again.
 * - **Signed out means the photo is dropped**: it belonged to the account that
 *   was signed in, and the next person to sign in may be someone else.
 */
export const useLostPhotoRecovery = (): void => {
  const router = useRouter();
  const { authStore } = useStores();
  const status = useStore(authStore, (s) => s.state.status);
  const hasLooked = useRef(false);

  useEffect(() => {
    if (!isAndroid()) return;
    if (status === StoreStatus.Unauthenticated) {
      recoveredPhotosStore.getState().clear();
      void PhotoPickNotes.clear();
      return;
    }
    if (status !== StoreStatus.Authenticated || hasLooked.current) return;
    hasLooked.current = true;
    void takeLostPhotos()
      .then((recovered) => {
        // Signed out while the photo was being read: it belonged to that account.
        if (recovered === null || authStore.getState().state.status !== StoreStatus.Authenticated) return;
        recoveredPhotosStore.getState().put(recovered);
        if (recovered.photos.length === Numbers.zero) PhotoPickFeedback.interrupted();
        // Cast: a runtime path is not in the typed-routes union.
        router.push(recovered.note.route as Href);
      })
      .catch(PhotoPickFeedback.failed);
  }, [status, router, authStore]);
};
