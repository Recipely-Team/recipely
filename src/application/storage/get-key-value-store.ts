import type { KeyValueStore } from '@shared-kernel/core';
import { container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import { noopKeyValueStore } from '@application/storage/noop-key-value-store';

/**
 * Resolves the platform key-value store from the DI container, falling back to
 * an inert no-op store when none is registered (DI-less unit test mounts). This
 * keeps presentation/application code off a concrete `@infrastructure` import.
 */
export const getKeyValueStore = (): KeyValueStore =>
  container.has(TOKENS.KeyValueStore)
    ? container.resolve<KeyValueStore>(TOKENS.KeyValueStore)
    : noopKeyValueStore;
