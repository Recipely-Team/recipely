/**
 * Moving caches and preferences from SecureStore to MMKV must not reset anyone: an update
 * that lost the saved language, the onboarding flag or the offline shopping outbox would be
 * a regression users notice at once. A key MMKV lacks is read from SecureStore, kept, and
 * deleted there. MMKV runs as its own in-memory mock under jest.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */

const mockSecure = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn((key: string): Promise<string | null> => Promise.resolve(mockSecure.get(key) ?? null)),
  setItemAsync: jest.fn((key: string, value: string): Promise<void> => {
    mockSecure.set(key, value);
    return Promise.resolve();
  }),
  deleteItemAsync: jest.fn((key: string): Promise<void> => {
    mockSecure.delete(key);
    return Promise.resolve();
  }),
}));

import { kvStore } from '@infrastructure/storage/kv-store';
import * as SecureStorage from 'expo-secure-store';
import { FailureCodes, ok } from '@shared-kernel/core';

describe('kvStore (native, MMKV)', () => {
  beforeEach(() => mockSecure.clear());

  it('round-trips a value without touching SecureStore', async () => {
    await kvStore.write('k.round', 'v');
    expect(await kvStore.read('k.round')).toEqual(ok('v'));
    expect(mockSecure.has('k.round')).toBe(false);
  });

  it('moves a value an earlier version kept in SecureStore on its first read', async () => {
    mockSecure.set('recipely.language.v1', 'tr');

    expect(await kvStore.read('recipely.language.v1')).toEqual(ok('tr'));
    expect(mockSecure.has('recipely.language.v1')).toBe(false);
    expect(await kvStore.read('recipely.language.v1')).toEqual(ok('tr'));
  });

  it('answers null for a key held nowhere, and a removal clears both stores', async () => {
    expect(await kvStore.read('k.none')).toEqual(ok(null));
    mockSecure.set('k.old', 'x');
    await kvStore.remove('k.old');
    expect(await kvStore.read('k.old')).toEqual(ok(null));
  });

  it('answers a failure, not a throw, when the phone cannot read its storage', async () => {
    jest.mocked(SecureStorage.getItemAsync).mockRejectedValueOnce(new Error('keystore'));

    expect(await kvStore.read('k.broken')).toMatchObject({ ok: false, failure: { code: FailureCodes.storageRead } });
  });
});
