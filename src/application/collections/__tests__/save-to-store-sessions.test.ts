import { CancelledFailure, NetworkFailure, ValidationFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { loadedItems } from '@application/store/paging/loaded-items';
import { configureSaveToStore } from '@application/collections/filing/save-to-store';
import { ListCollectionChoicesUseCase } from '@application/collections/filing/list-collection-choices-use-case';
import { SetRecipeFiledUseCase } from '@application/collections/filing/set-recipe-filed-use-case';
import { CreateCollectionUseCase } from '@application/collections/edit/create-collection-use-case';
import { fakeCollectionRepository } from '@application/__fixtures__/fake-collection-repository';

const setup = (collections: readonly CollectionEntity[] = [collectionOf({ id: 'c-1', name: 'Desserts', recipeCount: 2 }), collectionOf({ id: 'c-2', name: 'Soups', recipeCount: 5 })], filedIn: readonly string[] = ['c-2']) => {
  const repo = fakeCollectionRepository(collections, filedIn);
  const onFiled = jest.fn();
  const create = new CreateCollectionUseCase(repo);
  const store = configureSaveToStore({
    choices: new ListCollectionChoicesUseCase(repo),
    setFiled: new SetRecipeFiledUseCase(repo),
    create: (rawName) => create.execute(rawName),
    onFiled,
  });
  return { repo, onFiled, store };
};

const deferred = <T>() => {
  let settle: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => { settle = resolve; });
  return { promise, settle };
};

describe('save to store: toggling', () => {
  it('ignores a tap before any recipe is open', async () => {
    const { store } = setup();

    expect(await store.getState().toggle('c-1')).toBeNull();
  });

  it('ignores a tap on a collection the sheet does not list', async () => {
    const { repo, store } = setup();
    await store.getState().open('r-1');

    expect(await store.getState().toggle('c-unknown')).toBeNull();
    expect(repo.addRecipe).not.toHaveBeenCalled();
  });

  it('ignores a tap while the sheet is still loading', async () => {
    const { repo, store } = setup();
    const opening = store.getState().open('r-1');

    expect(await store.getState().toggle('c-1')).toBeNull();
    await opening;
    expect(repo.addRecipe).not.toHaveBeenCalled();
  });

  it('files the recipe but leaves the rows alone when the user signed out meanwhile', async () => {
    const { repo, store, onFiled } = setup();
    await store.getState().open('r-1');
    const slow = deferred<Result<void, never>>();
    repo.addRecipe.mockImplementationOnce(() => slow.promise as never);

    const pending = store.getState().toggle('c-1');
    store.getState().clear();
    slow.settle(ok(undefined));

    expect(await pending).toBeNull();
    expect(onFiled).not.toHaveBeenCalled();
    expect(store.getState().recipeId).toBeNull();
  });

  it('still tells the app the recipe was filed when the sheet moved to another recipe meanwhile', async () => {
    const { repo, store, onFiled } = setup();
    await store.getState().open('r-1');
    const slow = deferred<Result<void, never>>();
    repo.addRecipe.mockImplementationOnce(() => slow.promise as never);

    const pending = store.getState().toggle('c-1');
    await store.getState().open('r-2');
    slow.settle(ok(undefined));
    await pending;

    expect(onFiled).toHaveBeenCalledWith('r-1', 'c-1', true);
    expect(loadedItems(store.getState().choices).find((c) => c.collection.id === 'c-1')?.holdsRecipe).toBe(false);
  });
});

describe('save to store: making a collection', () => {
  it('makes the collection but files nothing when no recipe is open', async () => {
    const { repo, store } = setup();

    const result = await store.getState().createAndFile('Brunch');

    expect(result.ok).toBe(true);
    expect(repo.addRecipe).not.toHaveBeenCalled();
  });

  it('answers the made collection without touching the sheet when the user signed out meanwhile', async () => {
    const { repo, store, onFiled } = setup();
    await store.getState().open('r-1');
    const slow = deferred<Result<void, never>>();
    repo.addRecipe.mockImplementationOnce(() => slow.promise as never);

    const pending = store.getState().createAndFile('Brunch');
    await Promise.resolve();
    await Promise.resolve();
    store.getState().clear();
    slow.settle(ok(undefined));

    expect((await pending).ok).toBe(true);
    expect(onFiled).not.toHaveBeenCalled();
  });

  it('answers the refusal when filing fails after the user signed out meanwhile', async () => {
    const { repo, store } = setup();
    await store.getState().open('r-1');
    const slow = deferred<Result<void, never>>();
    repo.addRecipe.mockImplementationOnce(() => slow.promise as never);

    const pending = store.getState().createAndFile('Brunch');
    await Promise.resolve();
    await Promise.resolve();
    store.getState().clear();
    slow.settle(fail(new NetworkFailure('offline')) as never);

    expect((await pending).ok).toBe(false);
  });

  it('does not show a collection made for a recipe the sheet has left', async () => {
    const { repo, store, onFiled } = setup();
    await store.getState().open('r-1');
    const slow = deferred<Result<void, never>>();
    repo.addRecipe.mockImplementationOnce(() => slow.promise as never);

    const pending = store.getState().createAndFile('Brunch');
    await Promise.resolve();
    await Promise.resolve();
    await store.getState().open('r-2');
    slow.settle(ok(undefined));
    await pending;

    expect(onFiled).toHaveBeenCalledWith('r-1', 'c-new', true);
    expect(loadedItems(store.getState().choices).some((c) => c.collection.id === 'c-new')).toBe(false);
  });

  it('keeps the made collection out of the sheet of another recipe when filing is refused', async () => {
    const { repo, store } = setup();
    await store.getState().open('r-1');
    const slow = deferred<Result<void, never>>();
    repo.addRecipe.mockImplementationOnce(() => slow.promise as never);

    const pending = store.getState().createAndFile('Brunch');
    await Promise.resolve();
    await Promise.resolve();
    await store.getState().open('r-2');
    slow.settle(fail(new ValidationFailure('refused')) as never);

    expect((await pending).ok).toBe(false);
    expect(loadedItems(store.getState().choices).some((c) => c.collection.id === 'c-new')).toBe(false);
  });
});

describe('save to store: filing by name', () => {
  const many = (): CollectionEntity[] =>
    Array.from({ length: 25 }, (_, i) => collectionOf({ id: `c-${String(i + 1)}`, name: i === 22 ? 'Tacos' : `Folder ${String(i + 1)}` }));

  it('does not file again a recipe that is already in the collection found on a later page', async () => {
    const { repo, store } = setup(many(), ['c-23']);

    const result = await store.getState().fileByName('r-1', 'Tacos');

    expect(result.ok && result.value.wasCreated).toBe(false);
    expect(repo.addRecipe).not.toHaveBeenCalled();
  });

  it('says why when filing into the collection found on a later page is refused', async () => {
    const { repo, store } = setup(many(), []);
    repo.addRecipe.mockResolvedValueOnce(fail(new NetworkFailure('offline')));

    const result = await store.getState().fileByName('r-1', 'Tacos');

    expect(result.ok).toBe(false);
  });

  it('creates the collection when the search runs out of pages without finding it', async () => {
    const { repo, store } = setup(many(), []);

    const result = await store.getState().fileByName('r-1', 'Nowhere');

    expect(result.ok && result.value.wasCreated).toBe(true);
    expect(repo.create).toHaveBeenCalledTimes(1);
  });

  it('answers the refusal when making the missing collection is refused', async () => {
    const { repo, store } = setup([], []);
    repo.create.mockResolvedValueOnce(fail(new ValidationFailure('taken')));

    const result = await store.getState().fileByName('r-1', 'Brunch');

    expect(result.ok).toBe(false);
  });

  it('says why when the collection exists but filing the recipe is refused', async () => {
    const { repo, store } = setup();
    repo.addRecipe.mockResolvedValueOnce(fail(new NetworkFailure('offline')));

    const result = await store.getState().fileByName('r-1', 'Desserts');

    expect(result.ok).toBe(false);
  });

  it('answers cancelled when the sheet is reset under the lookup', async () => {
    const { repo, store } = setup();
    const slow = deferred<Result<never, never>>();
    repo.listChoices.mockImplementationOnce(() => slow.promise as never);

    const pending = store.getState().fileByName('r-1', 'Desserts');
    store.getState().clear();
    slow.settle(ok({ items: [], total: 0, page: 1, pageSize: 20, hasMore: false }) as never);

    const result = await pending;
    expect(!result.ok && result.failure).toBeInstanceOf(CancelledFailure);
  });
});

describe('save to store: offering', () => {
  it('does not open a sheet for a recipe the user left while it loaded', async () => {
    const { repo, store } = setup();
    const slow = deferred<Result<never, never>>();
    repo.listChoices.mockImplementationOnce(() => slow.promise as never);

    const offering = store.getState().offer('r-1');
    await store.getState().open('r-2');
    slow.settle(ok({ items: [], total: 0, page: 1, pageSize: 20, hasMore: false }) as never);
    await offering;

    expect(store.getState().recipeId).toBe('r-2');
  });
});
