/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockStore = {
  getItem: jest.fn(async (_key: string) => ({ ok: true as const, value: 'app: launched' as string | null })),
  setItem: jest.fn(async (_key: string, _value: string) => ({ ok: true as const, value: undefined })),
  removeItem: jest.fn(async (_key: string) => ({ ok: true as const, value: undefined })),
};
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual<object>('@infrastructure/constants/platform'), isWeb: () => true }));
jest.mock('@infrastructure/storage/kv-store', () => ({ kvStore: mockStore }));

import { CrashSentinel } from '@infrastructure/firebase/crash-sentinel';

/** A browser tab has no killed-process evidence to leave: the sentinel must not write, read or report anything there. */
describe('CrashSentinel on the web', () => {
  it('never touches storage and reports no previous death', async () => {
    await CrashSentinel.arm();
    await CrashSentinel.noteStep('import: editor');
    await CrashSentinel.disarm();

    await expect(CrashSentinel.consumePreviousSession()).resolves.toBeNull();
    expect(mockStore.getItem).not.toHaveBeenCalled();
    expect(mockStore.setItem).not.toHaveBeenCalled();
    expect(mockStore.removeItem).not.toHaveBeenCalled();
  });
});
