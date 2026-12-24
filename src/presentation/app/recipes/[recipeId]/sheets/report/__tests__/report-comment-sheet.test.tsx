/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockSuccessToast = jest.fn();
jest.mock('@presentation/base/feedback/show-toast', () => ({ showSuccessToast: (message: string) => mockSuccessToast(message) }));

import { act, type ReactTestInstance } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure, type Failure } from '@core/failure';
import { fail } from '@core/result/result-helpers';
import type { ApplicationStores } from '@application/di/application-stores';
import { blocksStoreOf } from '@application/__fixtures__/blocks-store-of';
import { fakeBlockRepository } from '@application/__fixtures__/fake-block-repository';
import { CommentEntity } from '@domain/comments/comment-entity';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { withName } from '@presentation/base/utils/with-name';
import { useCommentReport } from '@presentation/app/recipes/[recipeId]/hooks/comments/use-comment-report';
import { CommentCard } from '@presentation/app/recipes/[recipeId]/items/comment-card';
import { ReportCommentSheet } from '@presentation/app/recipes/[recipeId]/sheets/report/report-comment-sheet';
import { t } from '@presentation/i18n';
import { pinDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const NAME = 'Marco R.';
const copy = t().blocks;

const comment = (() => {
  const made = CommentEntity.create({ id: 'c1', body: 'Too salty', authorId: 'u-1', recipeId: 'r1', createdAt: new Date(), authorDisplayName: NAME, authorPhotoUrl: null, likeCount: 0 });
  if (!made.ok) throw new Error(made.failure.message);
  return made.value;
})();

/** The page's wiring, cut down to one comment and its sheet. */
const Screen = ({ gate, isOwn }: { gate: (action: () => void, message?: string) => void; isOwn: boolean }): React.JSX.Element => {
  const report = useCommentReport('r1', gate);
  return (
    <>
      <CommentCard
        body={comment.body}
        authorDisplayName={NAME}
        authorPhotoUrl={null}
        createdAt={comment.createdAt}
        isOwn={isOwn}
        likeCount={0}
        likedByMe={false}
        canLike
        onToggleLike={() => undefined}
        onReport={() => report.request(comment)}
      />
      <ReportCommentSheet report={report} />
    </>
  );
};

const open = (gate: (action: () => void, message?: string) => void = (action) => action(), isOwn = false) => {
  const reportComment = jest.fn<Promise<Failure | null>, [string, string, string]>(async () => null);
  const blocks = fakeBlockRepository();
  const { root } = renderComponent(<Screen gate={gate} isOwn={isOwn} />, {
    commentsStore: createStore(() => ({ reportComment })) as unknown as ApplicationStores['commentsStore'],
    blocksStore: blocksStoreOf(blocks),
  });
  return { root, reportComment, blocks };
};

const named = (root: ReactTestInstance, label: string): ReactTestInstance | undefined =>
  root
    .findAll((node) => typeof node.props['onPress'] === 'function' && typeof node.props['accessibilityRole'] === 'string')
    .filter((node) => node.props['accessibilityLabel'] === label || textContent(node).includes(label))
    .at(-1);

const press = async (root: ReactTestInstance, label: string): Promise<void> => {
  const button = named(root, label);
  if (button === undefined) throw new Error(`no "${label}" button`);
  expect(button.props['disabled']).not.toBe(true);
  await act(async () => (button.props['onPress'] as () => void)());
};

const MORE = withName(copy.commentOptions, NAME);
const BLOCK = withName(copy.block, NAME);

describe('reporting a comment', () => {
  beforeEach(() => jest.clearAllMocks());

  it('sends the picked reason', async () => {
    const { root, reportComment } = open();
    await press(root, MORE);
    expect(named(root, t().cookedPhotos.sendReport)?.props['disabled']).toBe(true);

    await press(root, copy.reasonUnsafeAdvice);
    await press(root, t().cookedPhotos.sendReport);
    expect(reportComment).toHaveBeenCalledWith('r1', 'c1', 'unsafe_advice');
    expect(mockSuccessToast).toHaveBeenCalledWith(copy.commentReported);
  });

  it('blocks the writer only after the question, and Cancel goes back to the reasons', async () => {
    const { root, blocks } = open();
    await press(root, MORE);
    await press(root, BLOCK);
    expect(textContent(root)).toContain(copy.body);
    expect(blocks.block).not.toHaveBeenCalled();

    await press(root, t().common.cancel);
    expect(textContent(root)).toContain(copy.reasonHarassment);

    await press(root, BLOCK);
    await press(root, copy.confirm);
    expect(blocks.block).toHaveBeenCalledWith('u-1');
    expect(mockSuccessToast).toHaveBeenCalledWith(withName(copy.blocked, NAME));
  });

  it('keeps the question open with the reason when the block fails', async () => {
    const { root, blocks } = open();
    blocks.block.mockResolvedValueOnce(fail(new NetworkFailure('offline')));
    await press(root, MORE);
    await press(root, BLOCK);
    await press(root, copy.confirm);
    expect(textContent(root)).toEqual(expect.arrayContaining([copy.body, t().errors.network.body]));
    expect(mockSuccessToast).not.toHaveBeenCalled();
  });

  it('asks a guest to sign in, and opens nothing', async () => {
    const gate = jest.fn();
    const { root } = open(gate);
    await press(root, MORE);
    expect(gate).toHaveBeenCalledWith(expect.any(Function), copy.signInToReport);
    expect(textContent(root)).not.toContain(copy.reasonHarassment);
  });

  it('is not offered on one’s own comment', () => {
    expect(named(open(undefined, true).root, MORE)).toBeUndefined();
  });
});
