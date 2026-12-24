/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockSheet = { isBusy: false, error: undefined as string | undefined, clearError: jest.fn(), run: jest.fn(async () => undefined) };
jest.mock('@presentation/base/hooks/interaction/use-sheet-request', () => ({ useSheetRequest: () => mockSheet }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import type { CommentEntity } from '@domain/comments/comment-entity';
import type { CommentReportReasonType } from '@domain/comments/comment-report-reason';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';
import { useCommentReport } from '@presentation/app/recipes/[recipeId]/hooks/comments/use-comment-report';

const COMMENT = { id: 'c1', authorId: 'u7', authorDisplayName: 'Zeynep' } as CommentEntity;
const REASON = 'spam' as CommentReportReasonType;

const mount = (requestGate: (run: () => void) => void = (run) => run()) => {
  const reportComment = jest.fn(async () => null);
  const block = jest.fn(async () => null);
  const hook = renderHookIn(() => useCommentReport('soup', requestGate as never), {
    commentsStore: createStore(() => ({ reportComment })),
    blocksStore: createStore(() => ({ block })),
  } as unknown as Partial<ApplicationStores>);
  return { hook, reportComment, block };
};

const sentRequest = () => mockSheet.run.mock.calls.at(-1) as unknown as [() => Promise<unknown>, string];

describe('useCommentReport', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSheet.isBusy = false;
  });

  it('opens the report sheet on the comment, clearing an old error, and counts the opening', () => {
    const { hook } = mount();

    act(() => hook.current.request(COMMENT));

    expect(mockSheet.clearError).toHaveBeenCalled();
    expect(hook.current).toMatchObject({ target: COMMENT, isOpen: true, opening: 1 });
    act(() => hook.current.request(COMMENT));
    expect(hook.current.opening).toBe(2);
  });

  it('does not open for a guest held at the gate', () => {
    const { hook } = mount(() => undefined);

    act(() => hook.current.request(COMMENT));

    expect(hook.current.isOpen).toBe(false);
  });

  it('closes the sheet, but not while a report is being sent', () => {
    const { hook } = mount();
    act(() => hook.current.request(COMMENT));
    mockSheet.isBusy = true;
    hook.rerender();
    act(() => hook.current.close());
    expect(hook.current.isOpen).toBe(true);

    mockSheet.isBusy = false;
    hook.rerender();
    act(() => hook.current.close());

    expect(hook.current.isOpen).toBe(false);
  });

  it('sends the chosen reason for this comment on this recipe', () => {
    const { hook, reportComment } = mount();
    act(() => hook.current.request(COMMENT));

    act(() => hook.current.send(REASON));
    void sentRequest()[0]();

    expect(reportComment).toHaveBeenCalledWith('soup', 'c1', REASON);
    expect(sentRequest()[1]).toBe(t().blocks.commentReported);
  });

  it('blocks the author of the comment and names them in the confirmation', () => {
    const { hook, block } = mount();
    act(() => hook.current.request(COMMENT));

    act(() => hook.current.blockAuthor());
    void sentRequest()[0]();

    expect(block).toHaveBeenCalledWith('u7');
    expect(sentRequest()[1]).toContain('Zeynep');
  });

  it('sends and blocks nothing when no comment was picked', () => {
    const { hook } = mount();

    hook.current.send(REASON);
    hook.current.blockAuthor();

    expect(mockSheet.run).not.toHaveBeenCalled();
  });
});
