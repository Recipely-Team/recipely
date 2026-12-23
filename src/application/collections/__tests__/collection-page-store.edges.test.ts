import { ErrorMessageKey, NotFoundFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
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


const deferred = <T>() => {
  let settle: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => { settle = resolve; });
  return { promise, settle };
};

describe('collection page store: edges', () => {
  it('pages the recipes on scroll', async () => {
    const { repo, store } = setup();
    await store.getState().open('c-1');

    await store.getState().loadMore();

    expect(repo.listRecipes).toHaveBeenCalledTimes(1);
  });

  it('drops a header that answers after the user opened another collection', async () => {
    const { repo, store } = setup();
    const slow = deferred<ReturnType<typeof ok>>();
    repo.get.mockReturnValueOnce(slow.promise as never);

    const first = store.getState().open('c-1');
    await store.getState().open('c-2');
    slow.settle(ok(collectionOf({ id: 'c-1', name: 'Weeknight' })));
    await first;

    expect(store.getState().collection?.id).toBe('c-2');
  });

  it('shows the failure when the header cannot be read', async () => {
    const { repo, store } = setup();
    repo.get.mockResolvedValueOnce(fail(new NotFoundFailure('gone', ErrorMessageKey.collectionNotFound)));

    await store.getState().open('c-1');

    expect(store.getState().failure).toBeInstanceOf(NotFoundFailure);
  });

  it('refreshes the header count after a recipe leaves the page', async () => {
    const { repo, store } = setup();
    await store.getState().open('c-1');
    repo.get.mockResolvedValueOnce(ok(collectionOf({ id: 'c-1', name: 'Weeknight', recipeCount: 1 })));

    store.getState().dropRecipe('r-1');
    await Promise.resolve();
    await Promise.resolve();

    expect(store.getState().collection?.recipeCount).toBe(1);
  });

  it('does nothing when the dropped recipe is not on the page', async () => {
    const { repo, store } = setup();
    await store.getState().open('c-1');
    repo.get.mockClear();

    store.getState().dropRecipe('ghost');

    expect(repo.get).not.toHaveBeenCalled();
  });

  it('does nothing when a recipe is dropped before any collection opened', () => {
    const { repo, store } = setup();

    store.getState().dropRecipe('r-1');

    expect(repo.get).not.toHaveBeenCalled();
  });

  it('keeps the header when the re-read after a drop lands on another collection', async () => {
    const { repo, store } = setup();
    await store.getState().open('c-1');
    const slow = deferred<ReturnType<typeof ok>>();
    repo.get.mockReturnValueOnce(slow.promise as never);

    store.getState().dropRecipe('r-1');
    await store.getState().open('c-2');
    slow.settle(ok(collectionOf({ id: 'c-1', name: 'Weeknight', recipeCount: 99 })));
    await Promise.resolve();
    await Promise.resolve();

    expect(store.getState().collection?.id).toBe('c-2');
  });

  it('does not refresh the header when the re-read after a drop fails', async () => {
    const { repo, store } = setup();
    await store.getState().open('c-1');
    repo.get.mockResolvedValueOnce(fail(new NotFoundFailure('gone')));

    store.getState().dropRecipe('r-1');
    await Promise.resolve();
    await Promise.resolve();

    expect(store.getState().collection?.recipeCount).toBe(2);
  });
});
