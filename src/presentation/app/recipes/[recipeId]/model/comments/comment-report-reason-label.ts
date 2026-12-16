import type { TranslationsType } from '@presentation/i18n';
import { CommentReportReason, type CommentReportReasonType } from '@domain/comments/comment-report-reason';

/** A comment's report reason in the reader's language. */
export const commentReportReasonLabel = (t: TranslationsType, reason: CommentReportReasonType): string => {
  switch (reason) {
    case CommentReportReason.Harassment: return t.blocks.reasonHarassment;
    case CommentReportReason.Offensive: return t.blocks.reasonOffensive;
    case CommentReportReason.Spam: return t.cookedPhotos.reasonSpam;
    case CommentReportReason.UnsafeAdvice: return t.blocks.reasonUnsafeAdvice;
  }
};
