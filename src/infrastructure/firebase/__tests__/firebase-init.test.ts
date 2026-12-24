/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockSetAnalyticsEnabled = jest.fn();
const mockSetCrashEnabled = jest.fn();
jest.mock('@infrastructure/firebase/analytics-service', () => ({
  analyticsService: { setEnabled: (isEnabled: boolean) => mockSetAnalyticsEnabled(isEnabled) as unknown },
}));
jest.mock('@infrastructure/firebase/crashlytics-service', () => ({
  setCrashReportingEnabled: (isEnabled: boolean) => mockSetCrashEnabled(isEnabled) as unknown,
}));

import { setDevFlag } from '@infrastructure/diagnostics/__fixtures__/set-dev-flag';
import { getFirebaseApp, initFirebase } from '@infrastructure/firebase/firebase-init';

describe('firebase-init (native)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSetAnalyticsEnabled.mockResolvedValue(undefined);
    mockSetCrashEnabled.mockResolvedValue(undefined);
  });

  afterEach(() => {
    setDevFlag(true);
  });

  it('has no JS-SDK app on native: Firebase is configured by the native files', () => {
    expect(getFirebaseApp()).toBeNull();
  });

  it('keeps analytics and crash collection off in development so dev activity never pollutes production metrics', async () => {
    await initFirebase();
    expect([mockSetAnalyticsEnabled.mock.calls, mockSetCrashEnabled.mock.calls]).toEqual([[[false]], [[false]]]);
  });

  it('turns both collections on in a release build', async () => {
    setDevFlag(false);
    await initFirebase();
    expect([mockSetAnalyticsEnabled.mock.calls, mockSetCrashEnabled.mock.calls]).toEqual([[[true]], [[true]]]);
  });

  it('still switches crash collection when analytics fails, and never rejects at launch', async () => {
    mockSetAnalyticsEnabled.mockRejectedValue(new Error('analytics unavailable'));
    await expect(initFirebase()).resolves.toBeUndefined();
    expect(mockSetCrashEnabled).toHaveBeenCalledTimes(1);
  });
});
