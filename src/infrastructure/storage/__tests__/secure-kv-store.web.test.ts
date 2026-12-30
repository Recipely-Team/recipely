/** The web has no keychain: its secret store is the plain one, behind the type that keeps secrets apart. */
import { InMemoryKeyValueStore, ok } from '@shared-kernel/core';
import { secureKvStore } from '@infrastructure/storage/secure-kv-store.web';

jest.mock('@infrastructure/storage/kv-store', () => {
  const kernel = jest.requireActual<typeof import('@shared-kernel/core')>('@shared-kernel/core');
  return { kvStore: new kernel.InMemoryKeyValueStore() satisfies InMemoryKeyValueStore };
});

it('keeps, reads and forgets through the web store', async () => {
  expect(secureKvStore.isSecure).toBe(true);
  await secureKvStore.write('device', 'abc');
  expect(await secureKvStore.read('device')).toEqual(ok('abc'));
  await secureKvStore.remove('device');
  expect(await secureKvStore.read('device')).toEqual(ok(null));
});
