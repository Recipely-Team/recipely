import type { SecureStore } from '@shared-kernel/core';
import { kvStore } from '@infrastructure/storage/kv-store';

/**
 * Web has no keychain: localStorage is the only store, so the secret store is that store.
 * The web session never lands here anyway — it rides an HttpOnly cookie.
 */
export const secureKvStore: SecureStore = {
  isSecure: true,
  read: (key) => kvStore.read(key),
  write: (key, value) => kvStore.write(key, value),
  remove: (key) => kvStore.remove(key),
};
