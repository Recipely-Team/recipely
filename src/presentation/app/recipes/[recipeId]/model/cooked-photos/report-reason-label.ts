import type { TranslationsType } from '@presentation/i18n';
import { CookedPhotoReportReason, type CookedPhotoReportReasonType } from '@domain/cooked-photos/cooked-photo-report-reason';

/** A report reason in the reader's language. */
export const reportReasonLabel = (t: TranslationsType, reason: CookedPhotoReportReasonType): string => {
  switch (reason) {
    case CookedPhotoReportReason.WrongDish: return t.cookedPhotos.reasonWrongDish;
    case CookedPhotoReportReason.Offensive: return t.cookedPhotos.reasonOffensive;
    case CookedPhotoReportReason.Spam: return t.cookedPhotos.reasonSpam;
    case CookedPhotoReportReason.StolenPhoto: return t.cookedPhotos.reasonStolenPhoto;
  }
};
