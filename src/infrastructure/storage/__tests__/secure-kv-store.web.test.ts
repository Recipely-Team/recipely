/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
// The native project resolves `kv-store` to the native file; the web pair is bound explicitly here.
jest.mock('@infrastructure/storage/kv-store', () => jest.requireActual('@infrastructure/storage/kv-store.web'));

import { secureKvStore } from '@infrastructure/storage/secure-kv-store.web';

describe('secureKvStore on the web', () => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'localStorage');
  });

  it('flags itself as a store that keeps secrets, so callers can refuse to put tokens in it', () => {
    expect(secureKvStore.isSecretStore).toBe(true);
  });

  it('answers a failure, not a throw, when the browser blocks storage (private mode)', async () => {
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
    };

    expect((await secureKvStore.getItem('k')).ok).toBe(false);
  });
});
