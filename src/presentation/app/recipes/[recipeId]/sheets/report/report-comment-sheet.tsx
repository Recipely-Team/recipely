import { CharConstants } from '@core/constants';
import { CommentReportReason } from '@domain/comments/comment-report-reason';
import type { useCommentReport } from '@presentation/app/recipes/[recipeId]/hooks/comments/use-comment-report';
import { commentReportReasonLabel } from '@presentation/app/recipes/[recipeId]/model/comments/comment-report-reason-label';
import { ReportSheet } from '@presentation/app/recipes/[recipeId]/sheets/report/report-sheet';
import { useTranslations } from '@presentation/i18n';

export interface ReportCommentSheetProps {
  report: ReturnType<typeof useCommentReport>;
}

const REASONS = Object.values(CommentReportReason);

/** Why a comment is being reported, or block the person who wrote it. */
export const ReportCommentSheet = ({ report }: ReportCommentSheetProps): React.JSX.Element => {
  const t = useTranslations();
  return (
    <ReportSheet
      key={report.opening}
      visible={report.isOpen}
      title={t.blocks.reportComment}
      options={REASONS.map((reason) => ({ reason, label: commentReportReasonLabel(t, reason) }))}
      personName={report.target?.authorDisplayName ?? CharConstants.empty}
      isBusy={report.isBusy}
      error={report.error}
      onSend={report.send}
      onBlock={report.blockAuthor}
      onClose={report.close}
    />
  );
};
