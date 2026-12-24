import { NetworkFailure, ValidationFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { StoreStatus } from '@application/store/store-status';
import { loadedItems } from '@application/store/paging/loaded-items';
import { ShoppingOutbox } from '@domain/shopping/outbox/shopping-outbox';
import { ShoppingPendingWriteKind } from '@domain/shopping/outbox/shopping-pending-write-kind';
import { fakeShoppingRepository, memoryShoppingOutbox, shoppingItemOf, shoppingStoreOf } from '@application/shopping/__fixtures__/shopping-fixtures';

const page = (items: ReturnType<typeof shoppingItemOf>[], total = items.length, hasMore = false) => ok({ items, total, page: 1, pageSize: 20, hasMore });
const ids = (store: ReturnType<typeof shoppingStoreOf>): string[] => loadedItems(store.getState().list).map((i) => `${i.id}${i.checked ? '+' : ''}`);
const deferred = <T>() => {
  let settle: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => { settle = resolve; });
  return { promise, settle };
};

const setup = async (items = [shoppingItemOf({ id: 'a', position: 0 }), shoppingItemOf({ id: 'b', position: 1 })], hasMore = false) => {
  const repo = fakeShoppingRepository();
  repo.list.mockResolvedValue(page(items, items.length, hasMore));
  const outbox = memoryShoppingOutbox();
  const store = shoppingStoreOf(repo, outbox.repo);
  await store.getState().load();
  return { repo, outbox, store };
};

describe('ShoppingListStore: counting and adding', () => {
  it('shows the count of lines still to buy after it is read', async () => {
    const { repo, store } = await setup();
    repo.countToBuy.mockResolvedValue(ok(7));

    await store.getState().loadToBuy();

    expect(store.getState().toBuy).toBe(7);
  });

  it('keeps the older count when a later read answers first', async () => {
    const { repo, store } = await setup();
    const slow = deferred<ReturnType<typeof ok<number>>>();
    repo.countToBuy.mockImplementationOnce(() => slow.promise).mockResolvedValueOnce(ok(2));

    const older = store.getState().loadToBuy();
    await store.getState().loadToBuy();
    slow.settle(ok(99));
    await older;

    expect(store.getState().toBuy).toBe(2);
  });

  it('does not show a count that lands after sign-out', async () => {
    const { repo, store } = await setup();
    const slow = deferred<ReturnType<typeof ok<number>>>();
    repo.countToBuy.mockImplementationOnce(() => slow.promise);

    const read = store.getState().loadToBuy();
    store.getState().clear();
    slow.settle(ok(5));
    await read;

    expect(store.getState().toBuy).toBeNull();
  });

  it('adds ready-made drafts and shows the lines', async () => {
    const { repo, store } = await setup();
    repo.add.mockResolvedValue(ok({ items: [shoppingItemOf({ id: 'n', label: 'Süt', position: -1 })], added: 1, merged: 0 }));

    const result = await store.getState().addDrafts([{ label: 'Süt', quantity: 1, unit: 'l', recipeId: null, recipeName: null }]);

    expect(result.ok).toBe(true);
    expect(ids(store)).toEqual(['n', 'a', 'b']);
  });

  it('does not show lines added by an answer that lands after sign-out', async () => {
    const { repo, store } = await setup();
    const slow = deferred<ReturnType<typeof ok>>();
    repo.add.mockImplementationOnce(() => slow.promise as never);

    const pending = store.getState().addText('süt');
    store.getState().clear();
    slow.settle(ok({ items: [shoppingItemOf({ id: 'late' })], added: 1, merged: 0 }));
    await pending;

    expect(ids(store)).not.toContain('late');
  });

  it('keeps a line that now sorts past the last loaded row for its own page', async () => {
    const { repo, store } = await setup([shoppingItemOf({ id: 'a', position: 0 }), shoppingItemOf({ id: 'b', position: 1 })], true);
    repo.add.mockResolvedValue(ok({ items: [shoppingItemOf({ id: 'far', position: 500 })], added: 1, merged: 0 }));

    await store.getState().addText('far away');

    expect(ids(store)).toEqual(['a', 'b']);
  });

  it('places a touched line when nothing is loaded yet without crashing', async () => {
    const repo = fakeShoppingRepository();
    const store = shoppingStoreOf(repo);
    repo.add.mockResolvedValue(ok({ items: [shoppingItemOf({ id: 'n' })], added: 1, merged: 0 }));

    expect((await store.getState().addText('süt')).ok).toBe(true);
  });
});

describe('ShoppingListStore: edits and clears', () => {
  it('shows an edited line in place', async () => {
    const { repo, store } = await setup();
    repo.update.mockResolvedValue(ok(shoppingItemOf({ id: 'a', label: 'Tam yağlı süt', position: 0 })));

    const result = await store.getState().edit('a', { label: 'Tam yağlı süt', quantityText: '2', unit: 'l' });

    expect(result.ok).toBe(true);
    expect(loadedItems(store.getState().list)[0]?.label).toBe('Tam yağlı süt');
  });

  it('returns the refusal of an edit and keeps the line', async () => {
    const { repo, store } = await setup();
    repo.update.mockResolvedValue(fail(new ValidationFailure('blank')));

    expect((await store.getState().edit('a', { label: ' ', quantityText: '', unit: '' })).ok).toBe(false);
    expect(loadedItems(store.getState().list)[0]?.label).toBe('Flour');
  });

  it('does not show an edit that lands after sign-out', async () => {
    const { repo, store } = await setup();
    const slow = deferred<ReturnType<typeof ok>>();
    repo.update.mockImplementationOnce(() => slow.promise as never);

    const pending = store.getState().edit('a', { label: 'x', quantityText: '', unit: '' });
    store.getState().clear();
    slow.settle(ok(shoppingItemOf({ id: 'a', label: 'late' })));
    await pending;

    expect(loadedItems(store.getState().list)).toEqual([]);
  });

  it('clears the checked lines and shrinks the total by what the server removed', async () => {
    const { repo, store } = await setup([shoppingItemOf({ id: 'a', position: 0 }), shoppingItemOf({ id: 'c', checked: true, position: 1 })]);
    repo.removeChecked.mockResolvedValue(ok(1));

    await store.getState().clearChecked();

    const list = store.getState().list;
    expect(ids(store)).toEqual(['a']);
    expect(list.status === StoreStatus.Loaded && list.total).toBe(1);
  });

  it('keeps the list when clearing the checked lines is refused', async () => {
    const { repo, store } = await setup();
    repo.removeChecked.mockResolvedValue(fail(new NetworkFailure('offline')));

    expect((await store.getState().clearChecked()).ok).toBe(false);
    expect(ids(store)).toEqual(['a', 'b']);
  });

  it('empties the whole list', async () => {
    const { repo, store } = await setup();
    repo.removeAll.mockResolvedValue(ok(2));

    await store.getState().clearAll();

    const list = store.getState().list;
    expect(list.status === StoreStatus.Loaded && [list.items.length, list.total, list.hasMore]).toEqual([0, 0, false]);
  });

  it('keeps the list when clearing everything is refused', async () => {
    const { repo, store } = await setup();
    repo.removeAll.mockResolvedValue(fail(new NetworkFailure('offline')));

    expect((await store.getState().clearAll()).ok).toBe(false);
    expect(ids(store)).toEqual(['a', 'b']);
  });

  it('does not touch a list that was never loaded when everything is cleared', async () => {
    const store = shoppingStoreOf();

    await store.getState().clearAll();

    expect(store.getState().list.status).toBe(StoreStatus.Idle);
  });
});

describe('ShoppingListStore: ticks and deletes', () => {
  it('a refused tick on a line that is not on screen changes nothing', async () => {
    const { repo, store } = await setup();
    repo.update.mockResolvedValue(fail(new ValidationFailure('refused')));

    const result = await store.getState().setChecked(shoppingItemOf({ id: 'ghost' }), true);

    expect(result.ok).toBe(false);
    expect(ids(store)).toEqual(['a', 'b']);
  });

  it('does not bring a deleted line back when a refresh already did', async () => {
    const { repo, store } = await setup();
    const slow = deferred<ReturnType<typeof fail>>();
    repo.remove.mockImplementationOnce(() => slow.promise as never);
    const item = loadedItems(store.getState().list)[0]!;

    const pending = store.getState().remove(item);
    await store.getState().refresh();
    slow.settle(fail(new ValidationFailure('refused')));
    await pending;

    expect(ids(store)).toEqual(['a', 'b']);
  });

  it('sends waiting changes after a successful delete', async () => {
    const { repo, store } = await setup();
    const item = loadedItems(store.getState().list)[0]!;

    expect((await store.getState().remove(item)).ok).toBe(true);
    expect(repo.remove).toHaveBeenCalledTimes(1);
  });
});

describe('ShoppingListStore: the outbox', () => {
  it('keeps an offline delete on screen and queues it', async () => {
    const { repo, outbox, store } = await setup();
    repo.remove.mockResolvedValue(fail(new NetworkFailure('offline')));

    const result = await store.getState().remove(loadedItems(store.getState().list)[0]!);

    expect(result.ok).toBe(true);
    expect(ids(store)).toEqual(['b']);
    expect(outbox.held().isEmpty()).toBe(false);
  });

  it('shows waiting changes over a freshly loaded page', async () => {
    const repo = fakeShoppingRepository();
    repo.list.mockResolvedValue(page([shoppingItemOf({ id: 'a', position: 0 }), shoppingItemOf({ id: 'b', position: 1 })]));
    const outbox = memoryShoppingOutbox(ShoppingOutbox.empty().with({ kind: ShoppingPendingWriteKind.Delete, itemId: 'a' }));
    repo.remove.mockResolvedValue(fail(new NetworkFailure('still offline')));
    const store = shoppingStoreOf(repo, outbox.repo);

    await store.getState().load();

    expect(ids(store)).toEqual(['b']);
  });

  it('re-reads the list and the count when the server refuses a waiting change', async () => {
    const repo = fakeShoppingRepository();
    repo.list.mockResolvedValue(page([shoppingItemOf({ id: 'a', position: 0 })]));
    repo.remove.mockResolvedValue(fail(new ValidationFailure('gone')));
    const outbox = memoryShoppingOutbox(ShoppingOutbox.empty().with({ kind: ShoppingPendingWriteKind.Delete, itemId: 'a' }));
    const store = shoppingStoreOf(repo, outbox.repo);
    await store.getState().load();
    await store.getState().syncPending();
    await store.getState().syncPending();

    expect(repo.countToBuy).toHaveBeenCalled();
  });

  it('refresh answers null on success and the failure when it fails', async () => {
    const { repo, store } = await setup();
    expect(await store.getState().refresh()).toBeNull();

    repo.list.mockResolvedValue(fail(new NetworkFailure('offline')));
    expect(await store.getState().refresh()).toBeInstanceOf(NetworkFailure);
    expect(store.getState().isRefreshing).toBe(false);
  });

  it('forgets the waiting changes on sign-out', async () => {
    const { outbox, store } = await setup();
    await store.getState().remove(loadedItems(store.getState().list)[0]!).catch(() => undefined);

    store.getState().clear();
    await Promise.resolve();

    expect(outbox.held().isEmpty()).toBe(true);
  });
});

describe('ShoppingListStore: when the outbox cannot keep a change', () => {
  const brokenOutbox = () => {
    const memory = memoryShoppingOutbox();
    return { ...memory, repo: { ...memory.repo, save: () => Promise.resolve(fail(new NetworkFailure('disk full'))) } };
  };

  it('puts an offline tick back when it cannot be queued', async () => {
    const repo = fakeShoppingRepository();
    repo.list.mockResolvedValue(page([shoppingItemOf({ id: 'a', position: 0 })]));
    repo.update.mockResolvedValue(fail(new NetworkFailure('offline')));
    const store = shoppingStoreOf(repo, brokenOutbox().repo);
    await store.getState().load();

    const result = await store.getState().setChecked(loadedItems(store.getState().list)[0]!, true);

    expect(result.ok).toBe(false);
    expect(ids(store)).toEqual(['a']);
  });

  it('puts an offline delete back when it cannot be queued', async () => {
    const repo = fakeShoppingRepository();
    repo.list.mockResolvedValue(page([shoppingItemOf({ id: 'a', position: 0 })]));
    repo.remove.mockResolvedValue(fail(new NetworkFailure('offline')));
    const store = shoppingStoreOf(repo, brokenOutbox().repo);
    await store.getState().load();

    const result = await store.getState().remove(loadedItems(store.getState().list)[0]!);

    expect(result.ok).toBe(false);
    expect(ids(store)).toEqual(['a']);
  });
});

describe('ShoppingListStore: windows and sessions', () => {
  it('leaves a touched line for its page when the loaded window is empty but more pages exist', async () => {
    const repo = fakeShoppingRepository();
    repo.list.mockResolvedValue(page([], 40, true));
    repo.add.mockResolvedValue(ok({ items: [shoppingItemOf({ id: 'n' })], added: 1, merged: 0 }));
    const store = shoppingStoreOf(repo);
    await store.getState().load();

    await store.getState().addText('süt');

    expect(ids(store)).toEqual([]);
  });

  it('shows no waiting changes over a list that failed to load', async () => {
    const repo = fakeShoppingRepository();
    repo.list.mockResolvedValue(fail(new NetworkFailure('offline')));
    const outbox = memoryShoppingOutbox(ShoppingOutbox.empty().with({ kind: ShoppingPendingWriteKind.Delete, itemId: 'a' }));
    const store = shoppingStoreOf(repo, outbox.repo);

    await store.getState().load();

    expect(store.getState().list.status).toBe(StoreStatus.Error);
  });

  it('does not act on a send report that lands after sign-out', async () => {
    const repo = fakeShoppingRepository();
    repo.list.mockResolvedValue(page([shoppingItemOf({ id: 'a', position: 0 })]));
    const slow = deferred<ReturnType<typeof fail>>();
    repo.remove.mockImplementation(() => slow.promise as never);
    const outbox = memoryShoppingOutbox(ShoppingOutbox.empty().with({ kind: ShoppingPendingWriteKind.Delete, itemId: 'a' }));
    const store = shoppingStoreOf(repo, outbox.repo);
    await store.getState().load();

    const sending = store.getState().syncPending();
    store.getState().clear();
    slow.settle(fail(new ValidationFailure('refused')));
    await sending;

    expect(repo.countToBuy).not.toHaveBeenCalled();
  });
});
