import { ErrorMessageKey, NotFoundFailure } from '@core/failure';
import { fail } from '@core/result/result-helpers';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { loadedItems } from '@application/store/paging/loaded-items';
import { StoreStatus } from '@application/store/store-status';
import { configureCollectionPageStore } from '@application/collections/page/collection-page-store';
import { GetCollectionUseCase } from '@application/collections/page/get-collection-use-case';
import { ListCollectionRecipesUseCase } from '@application/collections/page/list-collection-recipes-use-case';
import { fakeCollectionRepository } from '@application/__fixtures__/fake-collection-repository';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';

const setup = () => {
  const repo = fakeCollectionRepository(
    [collectionOf({ id: 'c-1', name: 'Weeknight', recipeCount: 2 }), collectionOf({ id: 'c-2', name: 'Soups' })],
    [],
    [recipeSummaryOf('r-1'), recipeSummaryOf('r-2')],
  );
  const markSaved = jest.fn();
  const store = configureCollectionPageStore({ get: new GetCollectionUseCase(repo), recipes: new ListCollectionRecipesUseCase(repo), markSaved });
  return { repo, markSaved, store };
};

const recipeIds = (store: ReturnType<typeof setup>['store']) => loadedItems(store.getState().recipes).map((r) => r.id);

describe('collection page store', () => {
  it('opens a collection with its header and recipes, and marks the recipes saved', async () => {
    const { repo, store, markSaved } = setup();
    await store.getState().open('c-1');
    expect(repo.listRecipes).toHaveBeenCalledWith('c-1', 1, expect.any(Number), undefined);
    expect(store.getState().collection?.name).toBe('Weeknight');
    expect(store.getState().failure).toBeNull();
    expect(recipeIds(store)).toEqual(['r-1', 'r-2']);
    expect(markSaved).toHaveBeenLastCalledWith(['r-1', 'r-2']);
  });

  it('re-opening the same collection refreshes without dropping the rows', async () => {
    const { store } = setup();
    await store.getState().open('c-1');
    const statuses: string[] = [];
    const unsubscribe = store.subscribe((state) => statuses.push(state.recipes.status));
    await store.getState().open('c-1');
    unsubscribe();
    expect(statuses).not.toContain(StoreStatus.Loading);
    expect(statuses).not.toContain(StoreStatus.Idle);
    expect(store.getState().collection?.id).toBe('c-1');
  });

  it('opening another collection drops the old header and rows first', async () => {
    const { store } = setup();
    await store.getState().open('c-1');
    const opening = store.getState().open('c-2');
    expect(store.getState()).toMatchObject({ collectionId: 'c-2', collection: null });
    expect(store.getState().recipes.status).toBe(StoreStatus.Loading);
    await opening;
    expect(store.getState().collection?.name).toBe('Soups');
  });

  it('a header that cannot be read sets the failure', async () => {
    const { repo, store } = setup();
    const gone = new NotFoundFailure('gone', ErrorMessageKey.collectionNotFound);
    repo.get.mockResolvedValueOnce(fail(gone));
    await store.getState().open('c-1');
    expect(store.getState().failure).toBe(gone);
    expect(store.getState().collection).toBeNull();
  });

  it('an unsaved recipe leaves the page and the header is re-read', async () => {
    const { repo, store } = setup();
    await store.getState().open('c-1');
    repo.get.mockClear();
    store.getState().dropRecipe('r-1');
    expect(recipeIds(store)).toEqual(['r-2']);
    expect(repo.get).toHaveBeenCalledWith('c-1');
  });

  it('a rename made elsewhere updates the open header', async () => {
    const { store } = setup();
    await store.getState().open('c-1');
    const renamed = collectionOf({ id: 'c-1', name: 'Fast dinners' });
    store.getState().applyChange('c-1', renamed);
    expect(store.getState().collection).toBe(renamed);
  });

  it('a rename of another collection leaves the open header alone', async () => {
    const { store } = setup();
    await store.getState().open('c-1');
    store.getState().applyChange('c-2', collectionOf({ id: 'c-2', name: 'Stews' }));
    expect(store.getState().collection?.name).toBe('Weeknight');
  });

  it('the open collection deleted elsewhere shows as not found', async () => {
    const { store } = setup();
    await store.getState().open('c-1');
    store.getState().applyChange('c-1', null);
    expect(store.getState().collection).toBeNull();
    expect(store.getState().failure).toBeInstanceOf(NotFoundFailure);
    expect(store.getState().failure?.messageKey).toBe(ErrorMessageKey.collectionNotFound);
  });

  it('holds nothing of the last account after a sign-out', async () => {
    const { store } = setup();
    await store.getState().open('c-1');

    store.getState().clear();

    expect(store.getState()).toMatchObject({ collectionId: null, collection: null, failure: null, recipes: { status: StoreStatus.Idle } });
  });
});
