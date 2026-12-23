import { waitForRecipeListQuery } from '@application/recipes/list/wait-for-recipe-list-query';
import type { StoreApi } from 'zustand/vanilla';
import type { RecipeListStore } from '@application/recipes/list/recipe-list-store-contract';

type Listener = (next: { state: unknown }) => void;

const feedOf = (initial: unknown, onSubscribe?: (move: (next: unknown) => void) => void) => {
  let state = initial;
  const listeners = new Set<Listener>();
  const move = (next: unknown): void => {
    state = next;
    listeners.forEach((listener) => listener({ state }));
  };
  const store = {
    getState: () => ({ state }),
    subscribe: (listener: Listener) => {
      listeners.add(listener);
      onSubscribe?.((next) => { state = next; });
      return () => listeners.delete(listener);
    },
  } as unknown as StoreApi<RecipeListStore>;
  return { store, move, listenerCount: () => listeners.size };
};

describe('waitForRecipeListQuery: edges', () => {
  afterEach(() => jest.useRealTimers());

  it('keeps waiting through states that answer neither the query nor a failure', async () => {
    jest.useFakeTimers();
    const feed = feedOf({ status: 'loading' });
    let isDone = false;

    const waiting = waitForRecipeListQuery(feed.store, 'çorba').then(() => { isDone = true; });
    feed.move({ status: 'loaded', query: 'başka', recipes: [] });
    feed.move({ status: 'loading' });
    await Promise.resolve();
    expect(isDone).toBe(false);

    feed.move({ status: 'loaded', query: 'çorba', recipes: [] });
    await waiting;

    expect(isDone).toBe(true);
    expect(feed.listenerCount()).toBe(0);
  });

  it('stops waiting on an error state', async () => {
    const feed = feedOf({ status: 'loading' });
    const waiting = waitForRecipeListQuery(feed.store, 'çorba');

    feed.move({ status: 'error', failure: {} });

    await expect(waiting).resolves.toBeUndefined();
  });

  it('gives up after the timeout and lets go of the store', async () => {
    jest.useFakeTimers();
    const feed = feedOf({ status: 'loading' });
    const waiting = waitForRecipeListQuery(feed.store, 'çorba');

    jest.advanceTimersByTime(4_000);

    await expect(waiting).resolves.toBeUndefined();
    expect(feed.listenerCount()).toBe(0);
  });

  it('does not wait out the timeout when the rows arrived while subscribing', async () => {
    jest.useFakeTimers();
    const feed = feedOf({ status: 'loading' }, (move) => move({ status: 'loaded', query: 'çorba', recipes: [] }));

    await expect(waitForRecipeListQuery(feed.store, 'çorba')).resolves.toBeUndefined();

    expect(feed.listenerCount()).toBe(0);
  });
});
