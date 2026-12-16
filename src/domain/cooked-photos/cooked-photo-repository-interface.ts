import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { Page } from '@domain/common/page';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import type { CookedPhotoReportReasonType } from '@domain/cooked-photos/cooked-photo-report-reason';
import type { PhotoFile } from '@domain/cooked-photos/photo-file';

export interface CookedPhotoRepositoryInterface {
  /** Newest first, without the ones this viewer reported. */
  listByRecipe(recipeId: string, page: number, pageSize: number): Promise<Result<Page<CookedPhotoEntity>, Failure>>;
  /** Answers once the photo has been checked; a refused photo is a failure and is not stored. */
  add(recipeId: string, photo: PhotoFile): Promise<Result<CookedPhotoEntity, Failure>>;
  /** For the cook's own photo, or any photo on the viewer's recipe. */
  remove(recipeId: string, photoId: string): Promise<Result<void, Failure>>;
  report(recipeId: string, photoId: string, reason: CookedPhotoReportReasonType): Promise<Result<void, Failure>>;
}
