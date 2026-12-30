/**
 * Contract test for the web `kvStore`: the `.web` variant must satisfy the same
 * `KeyValueStore` port over `localStorage`, round-tripping writes/reads and
 * returning `null` for absent keys. A minimal in-memory `localStorage` stands in
 * for the browser global (the jest environment is node, which has none).
 */
import { kvStore } from '@infrastructure/storage/kv-store.web';
import { FailureCodes, type KeyValueStore, ok } from '@shared-kernel/core';

const mem = new Map<string, string>();

beforeAll(() => {
  (globalThis as { localStorage: Storage }).localStorage = {
    getItem: (key: string): string | null => (mem.has(key) ? (mem.get(key) as string) : null),
    setItem: (key: string, value: string): void => {
      mem.set(key, value);
    },
    removeItem: (key: string): void => {
      mem.delete(key);
    },
    clear: (): void => mem.clear(),
    key: (): string | null => null,
    length: 0,
  };
});

describe('kvStore (web)', () => {
  const webStore: KeyValueStore = kvStore;

  beforeEach(() => {
    mem.clear();
  });

  it('returns null for a key that was never written', async () => {
    await expect(webStore.read('theme_id')).resolves.toEqual(ok(null));
  });

  it('round-trips a written value through localStorage', async () => {
    await webStore.write('theme_id', 'royal-purple');

    await expect(webStore.read('theme_id')).resolves.toEqual(ok('royal-purple'));
  });

  it('returns null again after the key is removed', async () => {
    await webStore.write('theme_id', 'royal-purple');

    await webStore.remove('theme_id');

    await expect(webStore.read('theme_id')).resolves.toEqual(ok(null));
  });

  it('answers a failure, not a throw, when the browser blocks storage (private mode)', async () => {
    const getItem = jest.spyOn(globalThis.localStorage, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    expect(await webStore.read('k')).toMatchObject({ ok: false, failure: { code: FailureCodes.storageRead } });
    getItem.mockRestore();
  });
});
