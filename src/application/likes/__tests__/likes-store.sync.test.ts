import type { StoreApi } from 'zustand/vanilla';
/**
 * Reported: like a recipe on its detail screen, go back, open it again — the
 * heart is empty. Re-entering re-renders the recipe from the detail cache, a
 * copy that was read BEFORE the like, and publishing it rewound the overlay to
 * `likedByMe: false`. A response can only overwrite the overlay when it is
 * newer than what produced it.
 */

import { configureLikesStore } from '@application/likes/likes-store';
import type { SetRecipeLikeUseCase } from '@application/likes/set-recipe-like-use-case';
import { ok } from '@core/result/result-helpers';
import type { LikesStore } from '@application/likes/likes-store-contract';
import { configureLikedRecipesStore } from '@application/recipes/liked/liked-recipes-store';
import type { LoadLikedRecipesUseCase } from '@application/likes/load-liked-recipes-use-case';
import { pinClock } from '@core/__fixtures__/pin-clock';

const NOW = new Date('2026-06-15T12:00:00.000Z');

beforeEach(() => {
  pinClock(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});

const RECIPE_ID = 'r-1';

const makeStore = (): StoreApi<LikesStore> =>
  configureLikesStore({
    setRecipeLike: { execute: () => Promise.resolve(ok(undefined)) } as unknown as SetRecipeLikeUseCase,
    likedRecipesStore: configureLikedRecipesStore({
      loadLikedRecipesUseCase: { execute: () => Promise.resolve(ok([])) } as unknown as LoadLikedRecipesUseCase,
    }),
  });

describe('likesStore.syncFromApi — freshness', () => {
  it('ignores a payload older than the like the user just made', async () => {
    const store = makeStore();
    store.getState().seed(RECIPE_ID, 3, false);
    const staleFetchedAt = NOW.getTime() - 10_000;

    await store.getState().toggle(RECIPE_ID);
    // The detail screen re-mounts and republishes its cached (pre-like) copy.
    store.getState().syncFromApi(RECIPE_ID, 3, false, staleFetchedAt);

    expect(store.getState().byRecipe[RECIPE_ID]?.likedByMe).toBe(true);
    expect(store.getState().byRecipe[RECIPE_ID]?.likeCount).toBe(4);
  });

  it('takes a payload read after the like — the server is right about the rest', async () => {
    const store = makeStore();
    store.getState().seed(RECIPE_ID, 3, false);

    await store.getState().toggle(RECIPE_ID);
    // A refetch that happened after the toggle: someone else liked it too.
    store.getState().syncFromApi(RECIPE_ID, 9, true, NOW.getTime() + 1_000);

    expect(store.getState().byRecipe[RECIPE_ID]?.likeCount).toBe(9);
    expect(store.getState().byRecipe[RECIPE_ID]?.likedByMe).toBe(true);
  });

  it('accepts an unlike made elsewhere when the payload is newer', () => {
    const store = makeStore();
    store.getState().seed(RECIPE_ID, 3, true);

    store.getState().syncFromApi(RECIPE_ID, 2, false, NOW.getTime() + 1_000);

    expect(store.getState().byRecipe[RECIPE_ID]?.likedByMe).toBe(false);
  });

  it('still fills an empty overlay whatever the payload date', () => {
    const store = makeStore();

    store.getState().syncFromApi(RECIPE_ID, 3, true, NOW.getTime() - 60_000);

    expect(store.getState().byRecipe[RECIPE_ID]?.likedByMe).toBe(true);
  });

  it('leaves an in-flight toggle alone', async () => {
    const store = makeStore();
    store.getState().seed(RECIPE_ID, 3, false);

    const toggling = store.getState().toggle(RECIPE_ID);
    store.getState().syncFromApi(RECIPE_ID, 3, false, NOW.getTime() + 1_000);
    expect(store.getState().byRecipe[RECIPE_ID]?.likedByMe).toBe(true);

    await toggling;
  });
});

describe('likesStore.toggle — count floor', () => {
  // The optimistic unlike used to subtract one with no floor: a stale 0 showed "-1".
  it('an unlike on a stale zero count never shows a negative like count', async () => {
    const store = makeStore();
    store.getState().seed(RECIPE_ID, 0, true);

    await store.getState().toggle(RECIPE_ID);

    expect(store.getState().byRecipe[RECIPE_ID]?.likedByMe).toBe(false);
    expect(store.getState().byRecipe[RECIPE_ID]?.likeCount).toBe(0);
  });
});
