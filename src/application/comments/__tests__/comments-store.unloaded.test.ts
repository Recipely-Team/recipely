import { configureCommentsStore } from '@application/comments/comments-store';
import type { ListCommentsUseCase } from '@application/comments/list/list-comments-use-case';
import type { AddCommentUseCase } from '@application/comments/add/add-comment-use-case';
import type { DeleteCommentUseCase } from '@application/comments/delete/delete-comment-use-case';
import type { ReportCommentUseCase } from '@application/comments/report/report-comment-use-case';
import type { SetCommentLikeUseCase } from '@application/comments/like/set-comment-like-use-case';
import { NetworkFailure, type Failure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { CommentEntity } from '@domain/comments/comment-entity';
import type { CommentEntityProps } from '@domain/comments/comment-entity-props';
import type { Page } from '@domain/common/page';
import type { CommentView } from '@domain/comments/comment-view';

const RECIPE_ID = 'recipe-3';

const makeComment = (
  { likedByMe = false, ...overrides }: Partial<CommentEntityProps> & { likedByMe?: boolean } = {},
): CommentView => {
  const result = CommentEntity.create({
    id: 'c1',
    body: 'Looks delicious!',
    authorId: 'author-9',
    recipeId: RECIPE_ID,
    createdAt: new Date('2026-05-11T12:00:00.000Z'),
    authorDisplayName: 'Ada Lovelace',
    authorPhotoUrl: null,
    likeCount: 5,
    ...overrides,
  });
  if (!result.ok) throw new Error('Test setup expected a valid Comment');
  return { comment: result.value, likedByMe };
};

interface LikeCall {
  recipeId: string;
  commentId: string;
  like: boolean;
}

interface StubConfig {
  seed: CommentView[];
  likeResult?: Result<void, Failure>;
  likePending?: Promise<Result<void, Failure>>;
  list?: (recipeId: string, page: number) => Promise<Result<Page<CommentView>, Failure>>;
  add?: Result<CommentEntity, Failure>;
  remove?: Result<void, Failure>;
  report?: Result<void, Failure>;
}

const pageOf = (items: CommentView[], total = items.length, page = 1, pageSize = 20): Page<CommentView> => ({
  items,
  total,
  page,
  pageSize,
  hasMore: page * pageSize < total,
});

const makeStore = (config: StubConfig) => {
  const likeCalls: LikeCall[] = [];
  const notConfigured = fail(new NetworkFailure('not configured'));

  const listComments = {
    execute: config.list ?? (() => Promise.resolve(ok(pageOf(config.seed)))),
  } as unknown as ListCommentsUseCase;
  const addComment = {
    execute: () => Promise.resolve(config.add ?? notConfigured),
  } as unknown as AddCommentUseCase;
  const deleteComment = {
    execute: () => Promise.resolve(config.remove ?? notConfigured),
  } as unknown as DeleteCommentUseCase;
  const reportComment = {
    execute: () => Promise.resolve(config.report ?? notConfigured),
  } as unknown as ReportCommentUseCase;
  const setCommentLike = {
    execute: (recipeId: string, commentId: string, like: boolean) => {
      likeCalls.push({ recipeId, commentId, like });
      return config.likePending ?? Promise.resolve(config.likeResult ?? ok(undefined));
    },
  } as unknown as SetCommentLikeUseCase;

  const store = configureCommentsStore({ listComments, addComment, deleteComment, reportComment, setCommentLike });

  return { store, likeCalls };
};


const deferred = <T>() => {
  let settle: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => { settle = resolve; });
  return { promise, settle };
};

describe('commentsStore on a thread that is not on screen', () => {
  it('has nothing more to load for a recipe whose first page was never read', async () => {
    const list = jest.fn(async () => ok(pageOf([])));
    const { store } = makeStore({ seed: [], list });

    await store.getState().loadMore('never-loaded');

    expect(list).not.toHaveBeenCalled();
    expect(store.getState().byRecipe['never-loaded']?.items ?? []).toEqual([]);
  });

  it('puts nothing back when a like fails after the user signed out and the thread was dropped', async () => {
    const failing = deferred<Result<void, Failure>>();
    const { store } = makeStore({ seed: [makeComment({ id: 'c1', likedByMe: false })], likePending: failing.promise });
    await store.getState().load(RECIPE_ID);

    const toggling = store.getState().toggleLike(RECIPE_ID, 'c1');
    store.getState().clear();
    failing.settle(fail(new NetworkFailure('offline')));
    const result = await toggling;

    expect(result.ok).toBe(false);
    expect(store.getState().byRecipe[RECIPE_ID]?.items ?? []).toEqual([]);
  });
});
