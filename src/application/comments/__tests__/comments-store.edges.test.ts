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
      return Promise.resolve(config.likeResult ?? ok(undefined));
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

const seededStore = async (config: StubConfig) => {
  const ctx = makeStore(config);
  await ctx.store.getState().load(RECIPE_ID);
  return ctx;
};

const idsOf = (store: ReturnType<typeof makeStore>['store']): string[] =>
  (store.getState().byRecipe[RECIPE_ID]?.items ?? []).map((c) => c.comment.id);

describe('commentsStore: posting', () => {
  it('shows a posted comment at once when the thread is loaded', async () => {
    const posted = makeComment({ id: 'new' });
    const { store } = await seededStore({ seed: [makeComment({ id: 'c1' })], add: ok(posted.comment) });

    const wasPosted = await store.getState().addComment(RECIPE_ID, 'Çok güzel');

    expect(wasPosted).toBe(true);
    expect(idsOf(store)).toEqual(['new', 'c1']);
    expect(store.getState().byRecipe[RECIPE_ID]?.isSubmitting).toBe(false);
  });

  it('reloads the thread when a comment is posted before it loaded', async () => {
    const list = jest.fn().mockResolvedValue(ok(pageOf([makeComment({ id: 'c1' })])));
    const { store } = makeStore({ seed: [], list, add: ok(makeComment({ id: 'new' }).comment) });

    const wasPosted = await store.getState().addComment(RECIPE_ID, 'Merhaba');
    await Promise.resolve();

    expect(wasPosted).toBe(true);
    expect(list).toHaveBeenCalledWith(RECIPE_ID, 1);
  });

  it('keeps the failure and stops submitting when the post is refused', async () => {
    const { store } = await seededStore({ seed: [makeComment()], add: fail(new NetworkFailure('offline')) });

    const wasPosted = await store.getState().addComment(RECIPE_ID, 'x');

    expect(wasPosted).toBe(false);
    expect(store.getState().byRecipe[RECIPE_ID]).toMatchObject({ isSubmitting: false, error: expect.any(NetworkFailure) });
  });

  it('writes nothing back for a post that is answered after sign-out', async () => {
    const slow = deferred<Result<CommentEntity, Failure>>();
    const addGate = jest.fn(() => slow.promise);
    const gated = configureCommentsStoreWith(addGate);
    await gated.getState().load(RECIPE_ID);

    const pending = gated.getState().addComment(RECIPE_ID, 'x');
    gated.getState().clear();
    slow.settle(ok(makeComment({ id: 'late' }).comment));

    expect(await pending).toBe(true);
    expect(gated.getState().byRecipe).toEqual({});
  });
});

const configureCommentsStoreWith = (add: () => Promise<Result<CommentEntity, Failure>>) =>
  configureCommentsStore({
    listComments: { execute: () => Promise.resolve(ok(pageOf([makeComment({ id: 'c1' })]))) } as unknown as ListCommentsUseCase,
    addComment: { execute: add } as unknown as AddCommentUseCase,
    deleteComment: { execute: () => Promise.resolve(ok(undefined)) } as unknown as DeleteCommentUseCase,
    reportComment: { execute: () => Promise.resolve(ok(undefined)) } as unknown as ReportCommentUseCase,
    setCommentLike: { execute: () => Promise.resolve(ok(undefined)) } as unknown as SetCommentLikeUseCase,
  });

describe('commentsStore: deleting and reporting', () => {
  it('removes a deleted comment and clears the error', async () => {
    const { store } = await seededStore({ seed: [makeComment({ id: 'c1' }), makeComment({ id: 'c2' })], remove: ok(undefined) });

    expect(await store.getState().deleteComment(RECIPE_ID, 'c1')).toBe(true);

    expect(idsOf(store)).toEqual(['c2']);
    expect(store.getState().byRecipe[RECIPE_ID]?.error).toBeNull();
  });

  it('keeps the comment and records the failure when the delete is refused', async () => {
    const { store } = await seededStore({ seed: [makeComment({ id: 'c1' })], remove: fail(new NetworkFailure('offline')) });

    expect(await store.getState().deleteComment(RECIPE_ID, 'c1')).toBe(false);

    expect(idsOf(store)).toEqual(['c1']);
    expect(store.getState().byRecipe[RECIPE_ID]?.error).toBeInstanceOf(NetworkFailure);
  });

  it('hides a reported comment and answers null', async () => {
    const { store } = await seededStore({ seed: [makeComment({ id: 'c1' }), makeComment({ id: 'c2' })], report: ok(undefined) });

    expect(await store.getState().reportComment(RECIPE_ID, 'c1', 'spam')).toBeNull();

    expect(idsOf(store)).toEqual(['c2']);
  });

  it('returns the failure and keeps the comment when the report is refused', async () => {
    const { store } = await seededStore({ seed: [makeComment({ id: 'c1' })], report: fail(new NetworkFailure('offline')) });

    expect(await store.getState().reportComment(RECIPE_ID, 'c1', 'spam')).toBeInstanceOf(NetworkFailure);

    expect(idsOf(store)).toEqual(['c1']);
  });

  it('does not touch the new session when a report is answered after sign-out', async () => {
    const { store } = await seededStore({ seed: [makeComment({ id: 'c1' })], report: ok(undefined) });
    const reporting = store.getState().reportComment(RECIPE_ID, 'c1', 'spam');

    store.getState().clear();

    expect(await reporting).toBeNull();
    expect(store.getState().byRecipe).toEqual({});
  });

  it('drops every comment of a blocked author from every thread', async () => {
    const { store } = await seededStore({ seed: [makeComment({ id: 'c1', authorId: 'bad' }), makeComment({ id: 'c2', authorId: 'good' })] });

    store.getState().removeAuthor('bad');

    expect(idsOf(store)).toEqual(['c2']);
  });
});

describe('commentsStore: likes on comments that left', () => {
  it('does not bring back a comment deleted while its like was on its way', async () => {
    const slow = deferred<Result<void, Failure>>();
    const { store } = await seededStore({ seed: [makeComment({ id: 'c1' })], remove: ok(undefined) });
    const ctx = configureCommentsStore({
      listComments: { execute: () => Promise.resolve(ok(pageOf([makeComment({ id: 'c1' })]))) } as unknown as ListCommentsUseCase,
      addComment: {} as unknown as AddCommentUseCase,
      deleteComment: { execute: () => Promise.resolve(ok(undefined)) } as unknown as DeleteCommentUseCase,
      reportComment: {} as unknown as ReportCommentUseCase,
      setCommentLike: { execute: () => slow.promise } as unknown as SetCommentLikeUseCase,
    });
    await ctx.getState().load(RECIPE_ID);

    const liking = ctx.getState().toggleLike(RECIPE_ID, 'c1');
    await ctx.getState().deleteComment(RECIPE_ID, 'c1');
    slow.settle(fail(new NetworkFailure('offline')));
    await liking;

    expect(idsOf(ctx)).toEqual([]);
    expect(idsOf(store)).toEqual(['c1']);
  });

  it('ignores a like for a thread that was never loaded', async () => {
    const { store } = makeStore({ seed: [] });

    expect((await store.getState().toggleLike(RECIPE_ID, 'c1')).ok).toBe(true);
  });
});
