import { useState } from 'react';
import type { CommentEntity } from '@domain/comments/comment-entity';
import type { CommentReportReasonType } from '@domain/comments/comment-report-reason';
import { useStores } from '@presentation/bootstrap/use-stores';
import type { UseGuestGateResult } from '@presentation/base/hooks/auth/use-guest-gate-result';
import { useSheetRequest } from '@presentation/base/hooks/interaction/use-sheet-request';
import { withName } from '@presentation/base/utils/with-name';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

/**
 * Reporting a comment, or blocking its writer, from the one sheet a comment's
 * "…" opens. Both need an account: a guest gets the sign-in prompt.
 *
 * @remarks
 * - **`target` outlives the sheet**, so the words stay while it slides away.
 * - **`opening` counts the openings**: the sheet is keyed by it and starts on
 *   the reasons every time.
 */
export const useCommentReport = (recipeId: string, requestGate: UseGuestGateResult['requestGate']) => {
  const t = useTranslations();
  const { commentsStore, blocksStore } = useStores();
  const [target, setTarget] = useState<CommentEntity | null>(null);
  const [isOpen, setOpen] = useState(false);
  const [opening, setOpening] = useState<number>(ValueConstants.zero);
  const { isBusy, error, clearError, run } = useSheetRequest(() => setOpen(false));

  return {
    target,
    isOpen,
    opening,
    isBusy,
    error,
    request: (comment: CommentEntity): void =>
      requestGate(() => {
        clearError();
        setTarget(comment);
        setOpening((n) => n + ValueConstants.one);
        setOpen(true);
      }, t.blocks.signInToReport),
    close: (): void => {
      if (!isBusy) setOpen(false);
    },
    send: (reason: CommentReportReasonType): void => {
      if (target !== null) void run(() => commentsStore.getState().reportComment(recipeId, target.id, reason), t.blocks.commentReported);
    },
    blockAuthor: (): void => {
      if (target !== null) void run(() => blocksStore.getState().block(target.authorId), withName(t.blocks.blocked, target.authorDisplayName));
    },
  };
};
