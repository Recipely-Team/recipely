import { ReportCommentUseCase } from '@application/comments/report/report-comment-use-case';
import { NetworkFailure } from '@core/failure';
import type { Failure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { CommentReportReason } from '@domain/comments/comment-report-reason';
import type { CommentRepositoryInterface } from '@domain/comments/comment-repository-interface';

const repoAnswering = (result: Result<void, Failure>): { repo: CommentRepositoryInterface; reports: string[] } => {
  const reports: string[] = [];
  const repo = {
    report: (recipeId: string, commentId: string, reason: string) => {
      reports.push(`${recipeId}/${commentId}/${reason}`);
      return Promise.resolve(result);
    },
  } as unknown as CommentRepositoryInterface;
  return { repo, reports };
};

describe('ReportCommentUseCase', () => {
  it('sends the report for that comment on that recipe with the chosen reason', async () => {
    const { repo, reports } = repoAnswering(ok(undefined));

    const result = await new ReportCommentUseCase(repo).execute('r1', 'c9', CommentReportReason.Spam);

    expect(result.ok).toBe(true);
    expect(reports).toEqual(['r1/c9/spam']);
  });

  it('hands the failure back when the report could not be sent, so the sheet can say so', async () => {
    const { repo } = repoAnswering(fail(new NetworkFailure('offline')));

    const result = await new ReportCommentUseCase(repo).execute('r1', 'c9', CommentReportReason.Harassment);

    expect(result.ok).toBe(false);
  });
});
