import { type KeyValueStore, ok } from '@shared-kernel/core';

/**
 * Null-object key-value store used only when no platform store is registered in
 * the container (unit tests that mount UI without the composition root). Reads
 * return `null` and writes are dropped, mirroring an empty secure store — the
 * real platform store is always registered before the UI mounts in the app.
 */
export const noopKeyValueStore: KeyValueStore = {
  read: async () => ok(null),
  write: async () => ok(undefined),
  remove: async () => ok(undefined),
};
