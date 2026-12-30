import type { Failure } from '@shared-kernel/core';
import type { PagedList } from '@application/store/paging/paged-list';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import type { CookedPhotoReportReasonType } from '@domain/cooked-photos/cooked-photo-report-reason';
import type { PhotoFile } from '@domain/cooked-photos/photo-file';

export interface CookedPhotosStore {
  /** The `cookedPhotos` flag; null until asked. Off, every entry point renders nothing. */
  enabled: boolean | null;
  byRecipe: Record<string, PagedList<CookedPhotoEntity>>;
  checkEnabled(): Promise<void>;
  load(recipeId: string): Promise<void>;
  loadMore(recipeId: string): Promise<void>;
  /** Resolves once the photo has been checked; null means it is on the recipe. */
  add(recipeId: string, photo: PhotoFile): Promise<Failure | null>;
  remove(recipeId: string, photoId: string): Promise<Failure | null>;
  /** On success the photo leaves the reporter's list. */
  report(recipeId: string, photoId: string, reason: CookedPhotoReportReasonType): Promise<Failure | null>;
  /** Takes a blocked person's photos out of every loaded list. */
  removeCook(userId: string): void;
  /** Drops every list. Called when the session ends: lists leave out what the viewer reported. */
  clear(): void;
}
