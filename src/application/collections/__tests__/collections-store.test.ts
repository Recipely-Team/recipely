import { ConflictFailure, ErrorMessageKey, NetworkFailure, ValidationFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { loadedItems } from '@application/store/paging/loaded-items';
import { StoreStatus } from '@application/store/store-status';
import { configureCollectionsStore } from '@application/collections/list/collections-store';
import { ListCollectionsUseCase } from '@application/collections/list/list-collections-use-case';
import { CreateCollectionUseCase } from '@application/collections/edit/create-collection-use-case';
import { RenameCollectionUseCase } from '@application/collections/edit/rename-collection-use-case';
import { DeleteCollectionUseCase } from '@application/collections/edit/delete-collection-use-case';
import { fakeCollectionRepository } from '@application/__fixtures__/fake-collection-repository';

const collections = (count: number) => Array.from({ length: count }, (_, i) => collectionOf({ id: `c-${i}`, name: `Collection ${i}` }));

const setup = (count = 3) => {
  const repo = fakeCollectionRepository(collections(count));
  const onChanged = jest.fn();
  const store = configureCollectionsStore({
    list: new ListCollectionsUseCase(repo),
    create: new CreateCollectionUseCase(repo),
    rename: new RenameCollectionUseCase(repo),
    remove: new DeleteCollectionUseCase(repo),
    onChanged,
  });
  return { repo, onChanged, store };
};

const ids = (store: ReturnType<typeof setup>['store']) => loadedItems(store.getState().collections).map((c) => c.id);
const total = (store: ReturnType<typeof setup>['store']) => {
  const list = store.getState().collections;
  return list.status === StoreStatus.Loaded ? list.total : null;
};

describe('collections store', () => {
  it('loads the first page', async () => {
    const { store } = setup(3);
    await store.getState().load();
    expect(store.getState().collections.status).toBe(StoreStatus.Loaded);
    expect(ids(store)).toEqual(['c-0', 'c-1', 'c-2']);
  });

  it('appends the next page on scroll', async () => {
    const { store } = setup(25);
    await store.getState().load();
    await store.getState().loadMore();
    expect(ids(store)).toHaveLength(25);
  });

  it('puts a new collection first and counts it', async () => {
    const { store } = setup(2);
    await store.getState().load();
    const result = await store.getState().create(' Soups ');
    expect(result.ok && result.value.name).toBe('Soups');
    expect(ids(store)).toEqual(['c-new', 'c-0', 'c-1']);
    expect(total(store)).toBe(3);
  });

  it('refuses a blank name without asking the server', async () => {
    const { repo, store } = setup(2);
    await store.getState().load();
    const result = await store.getState().create('   ');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.failure).toBeInstanceOf(ValidationFailure);
    expect(repo.create).not.toHaveBeenCalled();
    expect(ids(store)).toEqual(['c-0', 'c-1']);
  });

  it('renames in place and tells the open page', async () => {
    const { store, onChanged } = setup(3);
    await store.getState().load();
    const result = await store.getState().rename('c-1', 'Soups');
    expect(ids(store)).toEqual(['c-0', 'c-1', 'c-2']);
    expect(loadedItems(store.getState().collections)[1]!.name).toBe('Soups');
    expect(total(store)).toBe(3);
    expect(result.ok).toBe(true);
    if (result.ok) expect(onChanged).toHaveBeenCalledWith('c-1', result.value);
  });

  it('drops a deleted collection and tells the open page it is gone', async () => {
    const { store, onChanged } = setup(3);
    await store.getState().load();
    expect(await store.getState().remove('c-1')).toBeNull();
    expect(ids(store)).toEqual(['c-0', 'c-2']);
    expect(total(store)).toBe(2);
    expect(onChanged).toHaveBeenCalledWith('c-1', null);
  });

  it('a refused rename says why and changes nothing', async () => {
    const { repo, store, onChanged } = setup(3);
    await store.getState().load();
    const taken = new ConflictFailure('taken', 'name', ErrorMessageKey.collectionNameTaken);
    repo.rename.mockResolvedValueOnce(fail(taken));
    const before = store.getState().collections;
    expect(await store.getState().rename('c-1', 'Collection 0')).toEqual(fail(taken));
    expect(store.getState().collections).toBe(before);
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('a refused delete says why and keeps the row', async () => {
    const { repo, store, onChanged } = setup(3);
    await store.getState().load();
    const offline = new NetworkFailure('offline');
    repo.delete.mockResolvedValueOnce(fail(offline));
    expect(await store.getState().remove('c-1')).toBe(offline);
    expect(ids(store)).toEqual(['c-0', 'c-1', 'c-2']);
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('a create answered after sign-out does not land in the next session', async () => {
    const { repo, store } = setup(2);
    await store.getState().load();
    let answer: (value: ReturnType<typeof ok<CollectionEntity>>) => void = () => undefined;
    repo.create.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    const creating = store.getState().create('Soups');
    store.getState().clear();
    await store.getState().load();
    answer(ok(collectionOf({ id: 'c-late', name: 'Soups' })));
    await creating;
    expect(ids(store)).toEqual(['c-0', 'c-1']);
  });
});

describe('collections store: a delete answered after sign-out', () => {
  it('does not remove anything from the next session, nor announce a change', async () => {
    const { repo, store, onChanged } = setup(2);
    await store.getState().load();
    let answer: (value: ReturnType<typeof ok<void>>) => void = () => undefined;
    repo.delete.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    const removing = store.getState().remove('c-0');
    store.getState().clear();
    await store.getState().load();

    answer(ok(undefined));

    expect(await removing).toBeNull();
    expect(ids(store)).toEqual(['c-0', 'c-1']);
    expect(onChanged).not.toHaveBeenCalled();
  });
});
