import type { PhotoPickPurposeType } from '@presentation/base/photo-pick/photo-pick-purpose';
import type { RecoveredPhotos } from '@presentation/base/photo-pick/recovered-photos';

/** Holds photos that came back after a restart until the screen they belong to takes them. */
export interface RecoveredPhotosStore {
  waiting: RecoveredPhotos | null;
  put: (recovered: RecoveredPhotos) => void;
  /** Hands the photos over once, and only to the purpose and subject they were picked for. */
  take: (purpose: PhotoPickPurposeType, subjectId: string | null) => RecoveredPhotos | null;
  clear: () => void;
}
