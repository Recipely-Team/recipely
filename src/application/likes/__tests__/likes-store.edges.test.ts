import { configureLikesStore } from '@application/likes/likes-store';
import type { SetRecipeLikeUseCase } from '@application/likes/set-recipe-like-use-case';
import type { LikedRecipesStore } from '@application/recipes/liked/liked-recipes-store-contract';
import type { StoreApi } from 'zustand/vanilla';
import { fail, ok } from '@core/result/result-helpers';
import { ConflictFailure, NetworkFailure, type Failure } from '@core/failure';
import type { Result } from '@core/result/result';

const deferred = <T>() => {
  let settle: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => { settle = resolve; });
  return { promise, settle };
};

const build = (answer: () => Promise<Result<void, Failure>> = () => Promise.resolve(ok(undefined))) => {
  const removed: string[] = [];
  const execute = jest.fn(answer);
  const store = configureLikesStore({
    setRecipeLike: { execute } as unknown as SetRecipeLikeUseCase,
    likedRecipesStore: { getState: () => ({ removeLocal: (id: string) => removed.push(id) }) } as unknown as StoreApi<LikedRecipesStore>,
  });
  return { store, execute, removed };
};

describe('likes store: seeding and syncing', () => {
  it('keeps what it already holds when a recipe is seeded twice', () => {
    const { store } = build();
    store.getState().seed('r1', 4, true);

    store.getState().seed('r1', 9, false);

    expect(store.getState().byRecipe['r1']).toMatchObject({ likeCount: 4, likedByMe: true });
  });

  it('adopts a first payload for a recipe it has never seen', () => {
    const { store } = build();

    store.getState().syncFromApi('r1', 7, true, 1000);

    expect(store.getState().byRecipe['r1']).toMatchObject({ likeCount: 7, likedByMe: true, updatedAt: 1000 });
  });

  it('does not touch the state for a newer payload that says the same thing', () => {
    const { store } = build();
    store.getState().syncFromApi('r1', 7, true, 1000);
    const before = store.getState().byRecipe;

    store.getState().syncFromApi('r1', 7, true, 2000);

    expect(store.getState().byRecipe).toBe(before);
  });

  it('adopts a newer payload that changed the count or the like', () => {
    const { store } = build();
    store.getState().syncFromApi('r1', 7, true, 1000);

    store.getState().syncFromApi('r1', 8, true, 2000);
    expect(store.getState().byRecipe['r1']?.likeCount).toBe(8);

    store.getState().syncFromApi('r1', 8, false, 3000);
    expect(store.getState().byRecipe['r1']?.likedByMe).toBe(false);
  });

  it('ignores a payload older than what it holds', () => {
    const { store } = build();
    store.getState().syncFromApi('r1', 7, true, 2000);

    store.getState().syncFromApi('r1', 1, false, 1000);

    expect(store.getState().byRecipe['r1']?.likeCount).toBe(7);
  });
});

describe('likes store: toggling', () => {
  it('does nothing for a recipe it has never seen', async () => {
    const { store, execute } = build();

    const result = await store.getState().toggle('ghost');

    expect(result.ok).toBe(true);
    expect(execute).not.toHaveBeenCalled();
  });

  it('ignores a second tap while the first is on its way', async () => {
    const slow = deferred<Result<void, Failure>>();
    const { store, execute } = build(() => slow.promise);
    store.getState().seed('r1', 4, false);

    const first = store.getState().toggle('r1');
    const second = await store.getState().toggle('r1');
    slow.settle(ok(undefined));
    await first;

    expect(second.ok).toBe(true);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('puts the old like and count back when the server refuses', async () => {
    const { store, removed } = build(() => Promise.resolve(fail(new NetworkFailure('offline'))));
    store.getState().seed('r1', 4, true);

    const result = await store.getState().toggle('r1');

    expect(result.ok).toBe(false);
    expect(store.getState().byRecipe['r1']).toMatchObject({ likeCount: 4, likedByMe: true, isLoading: false });
    expect(removed).toEqual([]);
  });

  it('does not write an answer that lands after sign-out', async () => {
    const slow = deferred<Result<void, Failure>>();
    const { store, removed } = build(() => slow.promise);
    store.getState().seed('r1', 4, true);

    const pending = store.getState().toggle('r1');
    store.getState().clear();
    slow.settle(ok(undefined));
    await pending;

    expect(store.getState().byRecipe).toEqual({});
    expect(removed).toEqual([]);
  });
});

describe('likes store: the assistant asks for a state', () => {
  it('says the like state is not loaded for a recipe it does not know', async () => {
    const { store } = build();

    const result = await store.getState().setLiked('ghost', true);

    expect(!result.ok && result.failure).toBeInstanceOf(ConflictFailure);
  });

  it('says a like is already in flight while one is', async () => {
    const slow = deferred<Result<void, Failure>>();
    const { store } = build(() => slow.promise);
    store.getState().seed('r1', 4, false);
    const first = store.getState().toggle('r1');

    const result = await store.getState().setLiked('r1', true);
    slow.settle(ok(undefined));
    await first;

    expect(!result.ok && result.failure).toBeInstanceOf(ConflictFailure);
  });

  it('succeeds without a request when the recipe is already in the wanted state', async () => {
    const { store, execute } = build();
    store.getState().seed('r1', 4, true);

    const result = await store.getState().setLiked('r1', true);

    expect(result.ok).toBe(true);
    expect(execute).not.toHaveBeenCalled();
  });
});
