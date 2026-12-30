import { type Failure, type KeyValueStore, ok, type Result } from '@shared-kernel/core';
import { ShoppingOutbox } from '@domain/shopping/outbox/shopping-outbox';
import type { ShoppingOutboxRepositoryInterface } from '@domain/shopping/outbox/shopping-outbox-repository-interface';
import { SHOPPING_OUTBOX_STORAGE_KEY } from '@infrastructure/constants/storage';
import { toShoppingPendingWrites } from '@infrastructure/shopping/to-shopping-pending-writes';

const parseJson = (raw: string | null): unknown => {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

/** Implements `ShoppingOutboxRepositoryInterface` as one JSON list in the key-value store. */
export class ShoppingOutboxRepository implements ShoppingOutboxRepositoryInterface {
  constructor(private readonly kv: KeyValueStore) {}

  async load(): Promise<Result<ShoppingOutbox, Failure>> {
    const stored = await this.kv.read(SHOPPING_OUTBOX_STORAGE_KEY);
    if (!stored.ok) return stored;
    return ok(ShoppingOutbox.of(toShoppingPendingWrites(parseJson(stored.value))));
  }

  save(outbox: ShoppingOutbox): Promise<Result<void, Failure>> {
    return outbox.isEmpty()
      ? this.kv.remove(SHOPPING_OUTBOX_STORAGE_KEY)
      : this.kv.write(SHOPPING_OUTBOX_STORAGE_KEY, JSON.stringify(outbox.writes));
  }
}
