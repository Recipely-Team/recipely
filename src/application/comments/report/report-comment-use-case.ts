import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { CommentReportReasonType } from '@domain/comments/comment-report-reason';
import type { CommentRepositoryInterface } from '@domain/comments/comment-repository-interface';

/** Reports someone else's comment; the server hides it from the reporter from then on. */
export class ReportCommentUseCase {
  constructor(private readonly repo: CommentRepositoryInterface) {}

  execute(recipeId: string, commentId: string, reason: CommentReportReasonType): Promise<Result<void, Failure>> {
    return this.repo.report(recipeId, commentId, reason);
  }
}
