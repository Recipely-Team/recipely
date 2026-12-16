import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { CookedPhotoReportReasonType } from '@domain/cooked-photos/cooked-photo-report-reason';
import type { CookedPhotoRepositoryInterface } from '@domain/cooked-photos/cooked-photo-repository-interface';

/** Reports someone else's photo; the server hides it from the reporter from then on. */
export class ReportCookedPhotoUseCase {
  constructor(private readonly repo: CookedPhotoRepositoryInterface) {}

  execute(recipeId: string, photoId: string, reason: CookedPhotoReportReasonType): Promise<Result<void, Failure>> {
    return this.repo.report(recipeId, photoId, reason);
  }
}
