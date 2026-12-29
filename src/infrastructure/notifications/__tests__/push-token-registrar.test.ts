/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockIsAndroid = true;
const mockGetPermissions = jest.fn();
const mockGetDevicePushToken = jest.fn();
const mockUnregister = jest.fn();

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: () => mockGetPermissions() as unknown,
  getDevicePushTokenAsync: () => mockGetDevicePushToken() as unknown,
  unregisterForNotificationsAsync: () => mockUnregister() as unknown,
}));
jest.mock('@infrastructure/constants/platform', () => ({
  ...jest.requireActual<object>('@infrastructure/constants/platform'),
  isAndroid: () => mockIsAndroid,
}));

import { setDevFlag } from '@infrastructure/diagnostics/__fixtures__/set-dev-flag';
import { PermissionStatus } from 'expo-modules-core';
import { fail, ok } from '@core/result/result-helpers';
import { NetworkFailure } from '@core/failure';
import { registerPushToken, unregisterPushToken } from '@infrastructure/notifications/push-token-registrar';

describe('registerPushToken', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockIsAndroid = true;
    mockGetPermissions.mockResolvedValue({ status: PermissionStatus.GRANTED });
    mockGetDevicePushToken.mockResolvedValue({ data: 'fcm-token' });
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
    setDevFlag(true);
  });

  it('logs nothing in a release build when registration is skipped or refused', async () => {
    setDevFlag(false);
    await registerPushToken(jest.fn().mockResolvedValue(fail(new NetworkFailure('offline'))));
    mockGetDevicePushToken.mockRejectedValue(new Error('unsupported'));
    await registerPushToken(jest.fn());
    expect(warn).not.toHaveBeenCalled();
  });

  it('does nothing off Android: iOS tokens are raw APNs and the backend sends through FCM', async () => {
    mockIsAndroid = false;
    const register = jest.fn();
    await registerPushToken(register);
    expect(mockGetPermissions).not.toHaveBeenCalled();
    expect(register).not.toHaveBeenCalled();
  });

  it.each(['', null, undefined, 42])('registers nothing when the device hands back an unusable token (%p)', async (data) => {
    mockGetDevicePushToken.mockResolvedValue({ data });
    const register = jest.fn();
    await registerPushToken(register);
    expect(register).not.toHaveBeenCalled();
  });

  it('logs the backend failure code in development and does not throw when the backend refuses the token', async () => {
    const register = jest.fn().mockResolvedValue(fail(new NetworkFailure('offline')));
    await expect(registerPushToken(register)).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('stays silent when the backend accepts the token', async () => {
    await registerPushToken(jest.fn().mockResolvedValue(ok(undefined)));
    expect(warn).not.toHaveBeenCalled();
  });

  it('survives a device without push support (Expo Go, no Play services): skipped, never thrown', async () => {
    mockGetDevicePushToken.mockRejectedValue(new Error('no Google Play services'));
    const register = jest.fn();
    await expect(registerPushToken(register)).resolves.toBeUndefined();
    expect(register).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe('unregisterPushToken', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockIsAndroid = true;
    mockUnregister.mockResolvedValue(undefined);
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
    setDevFlag(true);
  });

  it('is quiet in a release build when the device cannot unregister', async () => {
    setDevFlag(false);
    mockUnregister.mockRejectedValue(new Error('unsupported'));
    await unregisterPushToken();
    expect(warn).not.toHaveBeenCalled();
  });

  it('voids the device token on Android so a signed-out account stops receiving pushes', async () => {
    await unregisterPushToken();
    expect(mockUnregister).toHaveBeenCalledTimes(1);
  });

  it('does nothing off Android', async () => {
    mockIsAndroid = false;
    await unregisterPushToken();
    expect(mockUnregister).not.toHaveBeenCalled();
  });

  it('does not block sign-out when the device cannot unregister', async () => {
    mockUnregister.mockRejectedValue(new Error('unsupported'));
    await expect(unregisterPushToken()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
