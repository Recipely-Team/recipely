/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockStore = {
  read: jest.fn(async (_key: string) => ({ ok: true as const, value: 'app: launched' as string | null })),
  write: jest.fn(async (_key: string, _value: string) => ({ ok: true as const, value: undefined })),
  remove: jest.fn(async (_key: string) => ({ ok: true as const, value: undefined })),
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
    expect(mockStore.read).not.toHaveBeenCalled();
    expect(mockStore.write).not.toHaveBeenCalled();
    expect(mockStore.remove).not.toHaveBeenCalled();
  });
});
