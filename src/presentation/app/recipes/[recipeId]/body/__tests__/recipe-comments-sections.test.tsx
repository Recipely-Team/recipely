/** The comments block on the phone and on the web: the same states and the same actions on both layouts. */
import { ActivityIndicator } from 'react-native';
import { act } from 'react-test-renderer';
import { CommentEntity } from '@domain/comments/comment-entity';
import type { CommentView } from '@domain/comments/comment-view';
import type { RecipeCommentsState } from '@application/comments/list/recipe-comments-state';
import { RecipeCommentsSection } from '@presentation/app/recipes/[recipeId]/body/recipe-comments-section';
import { WebRecipeDetailComments } from '@presentation/app/recipes/[recipeId]/body/web-recipe-detail-comments';
import { CommentListSkeleton } from '@presentation/app/recipes/[recipeId]/items/comment-list-skeleton';
import type { UseCommentHighlightResult } from '@presentation/app/recipes/[recipeId]/model/comments/use-comment-highlight-result';
import { callProp } from '@presentation/base/test-support/node-props';
import { isLabelDisabled, pressByLabel, pressByText, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { withName } from '@presentation/base/utils/with-name';
import { t } from '@presentation/i18n';

const commentView = (id: string, authorId = 'author-1', likedByMe = false): CommentView => {
  const created = CommentEntity.create({
    id,
    body: `Body ${id}`,
    authorId,
    recipeId: 'r1',
    createdAt: new Date('2026-05-11T12:00:00.000Z'),
    authorDisplayName: `Cook ${id}`,
    authorPhotoUrl: null,
    likeCount: 2,
  });
  if (!created.ok) throw new Error('invalid comment fixture');
  return { comment: created.value, likedByMe };
};

const stateOf = (overrides: Partial<RecipeCommentsState> = {}): RecipeCommentsState => ({
  items: [commentView('c1'), commentView('c2', 'me', true)],
  total: 2,
  page: 1,
  isLoading: false,
  isLoadingMore: false,
  isSubmitting: false,
  error: null,
  ...overrides,
});

const highlight = (overrides: Partial<UseCommentHighlightResult> = {}): UseCommentHighlightResult => ({
  targetCommentId: null,
  highlightedCommentId: null,
  registerTargetNode: () => undefined,
  scrollViewProps: {},
  ...overrides,
});

interface Handlers {
  onAddComment: jest.Mock;
  onLoadMore: jest.Mock;
  onToggleCommentLike: jest.Mock;
  onDeleteComment: jest.Mock;
  onReportComment: jest.Mock;
  onFocusCommentInput: jest.Mock;
}

const layouts = [
  ['RecipeCommentsSection (phone)', (state: RecipeCommentsState | undefined, h: Handlers, submitError: string | null, userHighlight: UseCommentHighlightResult): React.JSX.Element => (
    <RecipeCommentsSection
      commentState={state}
      userId="me"
      submitError={submitError}
      onFocusCommentInput={h.onFocusCommentInput}
      onAddComment={h.onAddComment}
      onLoadMoreComments={h.onLoadMore}
      onToggleCommentLike={h.onToggleCommentLike}
      onDeleteComment={h.onDeleteComment}
      onReportComment={h.onReportComment}
      commentHighlight={userHighlight}
    />
  )],
  ['WebRecipeDetailComments (web)', (state: RecipeCommentsState | undefined, h: Handlers, submitError: string | null, userHighlight: UseCommentHighlightResult): React.JSX.Element => (
    <WebRecipeDetailComments
      commentState={state}
      userId="me"
      submitError={submitError}
      onAddComment={h.onAddComment}
      onLoadMore={h.onLoadMore}
      onToggleCommentLike={h.onToggleCommentLike}
      onDeleteComment={h.onDeleteComment}
      onReportComment={h.onReportComment}
      commentHighlight={userHighlight}
    />
  )],
] as const;

describe.each(layouts)('%s', (_name, build) => {
  const mount = (
    state: RecipeCommentsState | undefined,
    submitError: string | null = null,
    userHighlight: UseCommentHighlightResult = highlight(),
  ): { root: ReturnType<typeof renderComponent>['root']; h: Handlers } => {
    const h: Handlers = {
      onAddComment: jest.fn(),
      onLoadMore: jest.fn(),
      onToggleCommentLike: jest.fn(),
      onDeleteComment: jest.fn(),
      onReportComment: jest.fn(),
      onFocusCommentInput: jest.fn(),
    };
    const { root } = renderComponent(build(state, h, submitError, userHighlight));
    return { root, h };
  };

  it('lists each comment with the thread size in the heading', () => {
    const { root } = mount(stateOf());

    expect(textContent(root)).toEqual(expect.arrayContaining(['Body c1', 'Body c2']));
    expect(textContent(root).some((text) => text.toLowerCase().startsWith(t().comments.title.toLowerCase()))).toBe(true);
  });

  it('says there are no comments for an empty thread and for one not yet loaded', () => {
    const empty = mount(stateOf({ items: [], total: 0 }));
    const unloaded = mount(undefined);

    expect(textContent(empty.root)).toContain(t().comments.empty);
    expect(textContent(unloaded.root)).toContain(t().comments.empty);
  });

  it('shows a loading placeholder instead of the thread while it loads', () => {
    const { root } = mount(stateOf({ isLoading: true, items: [], total: 0 }));

    expect(root.findAllByType(CommentListSkeleton).length + root.findAllByType(ActivityIndicator).length).toBe(1);
    expect(textContent(root)).not.toContain(t().comments.empty);
  });

  it('offers Load more only while the thread has more, and asks for the next page', () => {
    const more = mount(stateOf({ total: 10 }));
    const complete = mount(stateOf());

    pressByText(more.root, t().comments.loadMore);

    expect(more.h.onLoadMore).toHaveBeenCalledTimes(1);
    expect(textContent(complete.root)).not.toContain(t().comments.loadMore);
  });

  it('shows Loading on the load-more button while the next page is in flight', () => {
    const { root } = mount(stateOf({ total: 10, isLoadingMore: true }));

    expect(textContent(root)).toContain(t().common.loading);
  });

  it('cannot send an empty comment, sends a typed one, and blocks sending while one is posting', () => {
    const idle = mount(stateOf());
    expect(isLabelDisabled(idle.root, t().comments.send)).toBe(true);

    typeIntoLabel(idle.root, t().comments.placeholder, 'Çok lezzetli!');
    expect(isLabelDisabled(idle.root, t().comments.send)).toBe(false);
    pressByLabel(idle.root, t().comments.send);
    expect(idle.h.onAddComment).toHaveBeenCalledWith('Çok lezzetli!', expect.any(Function));

    const posting = mount(stateOf({ isSubmitting: true }));
    typeIntoLabel(posting.root, t().comments.placeholder, 'Another');
    expect(isLabelDisabled(posting.root, t().comments.send)).toBe(true);
  });

  it('shows why a comment could not be posted', () => {
    const { root } = mount(stateOf(), 'Too many comments');

    expect(textContent(root)).toContain('Too many comments');
  });

  it('routes like, delete (own comment only) and report to the right comment', () => {
    const { root, h } = mount(stateOf());

    pressByLabel(root, t().comments.like);
    pressByLabel(root, t().comments.unlike);
    pressByLabel(root, t().comments.delete);

    expect(h.onToggleCommentLike.mock.calls).toEqual([['c1'], ['c2']]);
    expect(h.onDeleteComment).toHaveBeenCalledWith('c2');
    // Only the viewer's own comment (c2) has Delete.
    expect(() => pressByLabel(root, t().comments.delete, 1)).toThrow();
    pressByLabel(root, withName(t().blocks.commentOptions, 'Cook c1'));
    expect(h.onReportComment).toHaveBeenCalledTimes(1);
  });

  it('registers the node of the comment a notification points at', () => {
    const registerTargetNode = jest.fn();
    const { root } = mount(stateOf(), null, highlight({ targetCommentId: 'c2', highlightedCommentId: 'c2', registerTargetNode }));

    expect(root.findAll((n) => n.props['nodeRef'] === registerTargetNode)).not.toHaveLength(0);
    expect(textContent(root)).toContain('Body c2');
  });
});

describe('RecipeCommentsSection (phone) composer focus', () => {
  it('tells the page when the composer gets focus, so it can scroll it into view', () => {
    const onFocusCommentInput = jest.fn();
    const { root } = renderComponent(
      <RecipeCommentsSection
        commentState={stateOf()}
        userId="me"
        submitError={null}
        onFocusCommentInput={onFocusCommentInput}
        onAddComment={jest.fn()}
        onLoadMoreComments={jest.fn()}
        onToggleCommentLike={jest.fn()}
        onDeleteComment={jest.fn()}
        onReportComment={jest.fn()}
        commentHighlight={highlight()}
      />,
    );

    act(() => {
      callProp(root.find((n) => n.props['placeholder'] === t().comments.placeholder && typeof n.props['onFocus'] === 'function'), 'onFocus');
    });

    expect(onFocusCommentInput).toHaveBeenCalledTimes(1);
  });
});
