/**
 * A build without the Crashlytics native module (Expo Go, a stripped test binary):
 * the wrapper must load, and every call must be a no-op — a crash reporter that
 * fails on launch is worse than none.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@react-native-firebase/crashlytics', () => {
  throw new Error('native module missing');
});
const mockNoteStep = jest.fn(async () => undefined);
jest.mock('@infrastructure/firebase/crash-sentinel', () => ({ CrashSentinel: { noteStep: () => mockNoteStep() } }));

import {
  logCrashBreadcrumb,
  recordCrash,
  setCrashAttributes,
  setCrashReportingEnabled,
  warmUpCrashReporting,
} from '@infrastructure/firebase/crashlytics-service';

describe('crashlytics-service without the native module', () => {
  it('loads, and every report call is a quiet no-op', async () => {
    expect(() => {
      warmUpCrashReporting();
      recordCrash(new Error('x'), 'ctx');
      setCrashAttributes({ a: 'b' });
    }).not.toThrow();
    await expect(setCrashReportingEnabled(true)).resolves.toBeUndefined();
  });

  it('still tells the sentinel where the app is, because that evidence lives on disk, not in Crashlytics', () => {
    logCrashBreadcrumb('opened recipe');
    expect(mockNoteStep).toHaveBeenCalledTimes(1);
  });
});
