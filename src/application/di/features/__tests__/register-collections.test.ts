import { createStore } from 'zustand/vanilla';
import type { StoreApi } from 'zustand/vanilla';
import type { Container } from '@core/di/container';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { StoreStatus } from '@application/store/store-status';
import type { SavedRecipesStore } from '@application/recipes/saved/saved-recipes-store-contract';
import { registerCollections } from '@application/di/features/register-collections';
import { fakeCollectionRepository } from '@application/__fixtures__/fake-collection-repository';

const loadedSaved = { status: StoreStatus.Loaded, items: [], page: 1, total: 2, hasMore: false, isLoadingMore: false, moreFailure: null };

const setup = async () => {
  const repo = fakeCollectionRepository([collectionOf({ id: 'c-1', name: 'Desserts' })], []);
  const container = { resolve: () => repo } as unknown as Container;
  const savedRecipesStore = createStore(() => ({ saved: loadedSaved, savedIds: new Set(['r-1', 'r-2']), unsaves: 0 })) as unknown as StoreApi<SavedRecipesStore>;
  const stores = registerCollections(container, { savedRecipesStore });
  await stores.collectionsStore.getState().load();
  repo.list.mockClear();
  return { repo, savedRecipesStore, stores };
};

/** The strip on My Recipes follows an unsave made anywhere else, not only on the next focus. */
describe('registerCollections — an unsave elsewhere', () => {
  // Review finding: unsaving a recipe from its own page left the strip's counts and covers stale
  // until My Recipes was focused again, although the server had taken it out of every collection.
  it('refreshes the strip when a saved recipe is unsaved', async () => {
    const { repo, savedRecipesStore } = await setup();
    savedRecipesStore.setState({ savedIds: new Set(['r-2']), unsaves: 1 });
    await Promise.resolve();
    expect(repo.list).toHaveBeenCalledTimes(1);
  });

  it('re-reads an open collection page, which may have held that recipe', async () => {
    const { repo, savedRecipesStore, stores } = await setup();
    await stores.collectionPageStore.getState().open('c-1');
    repo.get.mockClear();
    savedRecipesStore.setState({ savedIds: new Set(['r-2']), unsaves: 1 });
    await Promise.resolve();
    expect(repo.get).toHaveBeenCalledWith('c-1');
  });

  it('leaves the strip alone when a recipe is saved', async () => {
    const { repo, savedRecipesStore } = await setup();
    savedRecipesStore.setState({ savedIds: new Set(['r-1', 'r-2', 'r-3']) });
    await Promise.resolve();
    expect(repo.list).not.toHaveBeenCalled();
  });

  it('does not read anything on sign-out, when the saved list is cleared', async () => {
    const { repo, savedRecipesStore } = await setup();
    savedRecipesStore.setState({ saved: { status: StoreStatus.Idle }, savedIds: new Set<string>() });
    await Promise.resolve();
    expect(repo.list).not.toHaveBeenCalled();
  });

  // Review finding: a focus reload rebuilds the saved ids from page one, which looked like an unsave.
  it('does not refetch when a reload of the saved list drops ids it had not reached', async () => {
    const { repo, savedRecipesStore } = await setup();
    savedRecipesStore.setState({ savedIds: new Set(['r-1']) });
    await Promise.resolve();
    expect(repo.list).not.toHaveBeenCalled();
  });
});
