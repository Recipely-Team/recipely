import { type Failure, type KeyValueStore, ok, type Result } from '@shared-kernel/core';

/**
 * In-memory test double for `KeyValueStore`. Backed by a `Map`, it round-trips
 * writes and reads exactly like the platform store, returning `null` for missing
 * keys. The synchronous `seed`, `peek`, and `clear` helpers let a test arrange
 * and assert on the backing without awaiting the async port surface.
 */
export class FakeKeyValueStore implements KeyValueStore {
  private readonly entries = new Map<string, string>();

  read(key: string): Promise<Result<string | null, Failure>> {
    return Promise.resolve(ok(this.entries.get(key) ?? null));
  }

  write(key: string, value: string): Promise<Result<void, Failure>> {
    this.entries.set(key, value);
    return Promise.resolve(ok(undefined));
  }

  remove(key: string): Promise<Result<void, Failure>> {
    this.entries.delete(key);
    return Promise.resolve(ok(undefined));
  }

  /** Synchronously plants a value, as if it were persisted before the test ran. */
  seed(key: string, value: string): void {
    this.entries.set(key, value);
  }

  /** Synchronously reads the backing value (or `null`) for a persistence assertion. */
  peek(key: string): string | null {
    return this.entries.get(key) ?? null;
  }

  /** Empties the backing store between tests so no state leaks across cases. */
  clear(): void {
    this.entries.clear();
  }
}
