import { NetworkFailure, NotFoundFailure, ValidationFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { ShoppingOutbox } from '@domain/shopping/outbox/shopping-outbox';
import { ShoppingPendingWriteKind } from '@domain/shopping/outbox/shopping-pending-write-kind';
import type { ShoppingOutboxRepositoryInterface } from '@domain/shopping/outbox/shopping-outbox-repository-interface';
import { FlushShoppingOutboxUseCase } from '@application/shopping/sync/flush-shopping-outbox-use-case';
import { QueueShoppingWriteUseCase } from '@application/shopping/sync/queue-shopping-write-use-case';
import { applyPendingShoppingWrites } from '@application/shopping/sync/apply-pending-shopping-writes';
import { AddShoppingItemUseCase } from '@application/shopping/write/add-shopping-item-use-case';
import { fakeShoppingRepository, memoryShoppingOutbox, shoppingItemOf } from '@application/shopping/__fixtures__/shopping-fixtures';

const check = (itemId: string, isChecked: boolean) => ({ kind: ShoppingPendingWriteKind.Check, itemId, isChecked }) as const;
const remove = (itemId: string) => ({ kind: ShoppingPendingWriteKind.Delete, itemId }) as const;
const unreadable: ShoppingOutboxRepositoryInterface = {
  load: async () => fail(new NetworkFailure('disk')),
  save: async () => ok(undefined),
};
const unwritable = (initial: ShoppingOutbox): ShoppingOutboxRepositoryInterface => ({
  load: async () => ok(initial),
  save: async () => fail(new NetworkFailure('disk full')),
});

describe('FlushShoppingOutboxUseCase', () => {
  it('answers the failure when the outbox cannot be read', async () => {
    expect((await new FlushShoppingOutboxUseCase(fakeShoppingRepository(), unreadable).execute()).ok).toBe(false);
  });

  it('answers the failure when what is left cannot be saved', async () => {
    const repo = fakeShoppingRepository();
    repo.remove.mockResolvedValue(ok(undefined));
    const outbox = unwritable(ShoppingOutbox.of([remove('a')]));

    expect((await new FlushShoppingOutboxUseCase(repo, outbox).execute()).ok).toBe(false);
  });

  it('sends nothing for an empty outbox', async () => {
    const repo = fakeShoppingRepository();

    const result = await new FlushShoppingOutboxUseCase(repo, memoryShoppingOutbox().repo).execute();

    expect(result.ok && [result.value.sent, result.value.refused]).toEqual([0, 0]);
    expect(repo.remove).not.toHaveBeenCalled();
  });

  it('counts a gone line as sent, a refused one as refused, and keeps what could not be reached', async () => {
    const repo = fakeShoppingRepository();
    repo.remove.mockResolvedValueOnce(fail(new NotFoundFailure('gone'))).mockResolvedValueOnce(fail(new ValidationFailure('no')));
    repo.update.mockResolvedValue(fail(new NetworkFailure('offline')));
    const outbox = memoryShoppingOutbox(ShoppingOutbox.of([remove('a'), remove('b'), check('c', true)]));

    const result = await new FlushShoppingOutboxUseCase(repo, outbox.repo).execute();

    expect(result.ok && [result.value.sent, result.value.refused]).toEqual([1, 1]);
    expect(outbox.held().writes.map((w) => w.itemId)).toEqual(['c']);
  });
});

describe('QueueShoppingWriteUseCase', () => {
  it('answers the failure when the outbox cannot be read', async () => {
    expect((await new QueueShoppingWriteUseCase(unreadable).execute(remove('a'))).ok).toBe(false);
  });

  it('answers the failure when the write cannot be saved', async () => {
    expect((await new QueueShoppingWriteUseCase(unwritable(ShoppingOutbox.empty())).execute(remove('a'))).ok).toBe(false);
  });

  it('keeps only the latest change to one line', async () => {
    const outbox = memoryShoppingOutbox();
    const queue = new QueueShoppingWriteUseCase(outbox.repo);

    await queue.execute(check('a', true));
    await queue.execute(check('a', false));

    expect(outbox.held().writes).toEqual([check('a', false)]);
  });
});

describe('applyPendingShoppingWrites', () => {
  it('drops a line with a waiting delete, applies a waiting tick, and leaves the rest', () => {
    const items = [shoppingItemOf({ id: 'a' }), shoppingItemOf({ id: 'b' }), shoppingItemOf({ id: 'c' })];

    const applied = applyPendingShoppingWrites(items, ShoppingOutbox.of([remove('a'), check('b', true)]));

    expect(applied.removed).toBe(1);
    expect(applied.items.map((i) => `${i.id}${i.checked ? '+' : ''}`)).toEqual(['b+', 'c']);
  });
});

describe('AddShoppingItemUseCase', () => {
  it('adds a line whose text carries no amount as a plain label', async () => {
    const repo = fakeShoppingRepository();

    await new AddShoppingItemUseCase(repo).execute('  süt  ');

    expect(repo.add).toHaveBeenCalledWith([expect.objectContaining({ label: 'süt', quantity: null })]);
  });

  it('refuses a blank line without a request', async () => {
    const repo = fakeShoppingRepository();

    const result = await new AddShoppingItemUseCase(repo).execute('   ');

    expect(result.ok).toBe(false);
    expect(repo.add).not.toHaveBeenCalled();
  });
});
