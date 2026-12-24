/**
 * Contract test for the WEB half of the push-token pair: the native file is what
 * Jest resolves everywhere else, so this suite imports `.web` by its explicit path
 * (as `analytics-service.web` is covered). The VAPID key is read when the module
 * loads, so each test loads a fresh copy under the environment it names.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockApp: object | null = { name: 'app' };
let mockSupported = true;
const mockGetToken = jest.fn();
const mockDeleteToken = jest.fn();

jest.mock('@infrastructure/firebase/firebase-init.web', () => ({ getFirebaseApp: () => mockApp }));
jest.mock('firebase/messaging', () => ({
  getMessaging: () => ({ id: 'messaging' }),
  getToken: (...args: unknown[]) => mockGetToken(...args) as unknown,
  deleteToken: (...args: unknown[]) => mockDeleteToken(...args) as unknown,
  isSupported: async () => mockSupported,
}));

import { setDevFlag } from '@infrastructure/diagnostics/__fixtures__/set-dev-flag';
import { fail, ok } from '@core/result/result-helpers';
import { NetworkFailure } from '@core/failure';
import { DevicePlatform } from '@domain/notifications/device-platform';

type Registrar = typeof import('@infrastructure/notifications/push-token-registrar.web');
const scope = globalThis as unknown as { Notification?: { permission: string } };

/** A fresh module, so the VAPID key it captured is the one the test set. */
const load = (vapidKey: string | undefined): Registrar => {
  const previous = process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY;
  if (vapidKey === undefined) delete process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY;
  else process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY = vapidKey;
  let registrar!: Registrar;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    registrar = require('@infrastructure/notifications/push-token-registrar.web') as Registrar;
  });
  if (previous === undefined) delete process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY;
  else process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY = previous;
  return registrar;
};

describe('registerPushToken (web)', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockApp = { name: 'app' };
    mockSupported = true;
    scope.Notification = { permission: 'granted' };
    mockGetToken.mockResolvedValue('web-token');
    mockDeleteToken.mockResolvedValue(true);
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
    delete scope.Notification;
    setDevFlag(true);
  });

  it('registers the browser token as a web device once notifications are allowed', async () => {
    const register = jest.fn().mockResolvedValue(ok(undefined));
    await load('vapid').registerPushToken(register);
    expect(register).toHaveBeenCalledWith('web-token', DevicePlatform.Web);
    expect(mockGetToken).toHaveBeenCalledWith({ id: 'messaging' }, { vapidKey: 'vapid' });
  });

  it('skips a browser with no Notification API', async () => {
    delete scope.Notification;
    const register = jest.fn();
    await load('vapid').registerPushToken(register);
    expect(register).not.toHaveBeenCalled();
  });

  it('warns in development and skips when no VAPID key was configured', async () => {
    const register = jest.fn();
    await load(undefined).registerPushToken(register);
    expect(register).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('skips the VAPID warning in a release build', async () => {
    setDevFlag(false);
    await load(undefined).registerPushToken(jest.fn());
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    ['the browser lacks messaging support', () => (mockSupported = false)],
    ['Firebase is not configured', () => (mockApp = null)],
    ['permission was not granted (never prompts on load)', () => (scope.Notification = { permission: 'default' })],
  ])('registers nothing when %s', async (_name, arrange) => {
    arrange();
    const register = jest.fn();
    await load('vapid').registerPushToken(register);
    expect(register).not.toHaveBeenCalled();
    expect(mockGetToken).not.toHaveBeenCalled();
  });

  it('registers nothing when Firebase answers an empty token', async () => {
    mockGetToken.mockResolvedValue('');
    const register = jest.fn();
    await load('vapid').registerPushToken(register);
    expect(register).not.toHaveBeenCalled();
  });

  it('logs in development when the backend refuses the token, and never throws', async () => {
    const register = jest.fn().mockResolvedValue(fail(new NetworkFailure('offline')));
    await expect(load('vapid').registerPushToken(register)).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('is quiet in a release build when the backend refuses the token', async () => {
    setDevFlag(false);
    await load('vapid').registerPushToken(jest.fn().mockResolvedValue(fail(new NetworkFailure('offline'))));
    expect(warn).not.toHaveBeenCalled();
  });

  it('turns a missing service worker (getToken throws) into a skip', async () => {
    mockGetToken.mockRejectedValue(new Error('no service worker'));
    const register = jest.fn();
    await expect(load('vapid').registerPushToken(register)).resolves.toBeUndefined();
    expect(register).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('is quiet in a release build when getToken throws', async () => {
    setDevFlag(false);
    mockGetToken.mockRejectedValue(new Error('no service worker'));
    await load('vapid').registerPushToken(jest.fn());
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('unregisterPushToken (web)', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockApp = { name: 'app' };
    mockSupported = true;
    scope.Notification = { permission: 'granted' };
    mockDeleteToken.mockResolvedValue(true);
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
    delete scope.Notification;
    setDevFlag(true);
  });

  it('deletes the browser token so a signed-out account stops receiving pushes', async () => {
    await load('vapid').unregisterPushToken();
    expect(mockDeleteToken).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['no VAPID key', () => undefined, undefined],
    ['no Notification API', () => delete scope.Notification, 'vapid'],
    ['notifications not granted', () => (scope.Notification = { permission: 'denied' }), 'vapid'],
    ['messaging unsupported', () => (mockSupported = false), 'vapid'],
    ['Firebase not configured', () => (mockApp = null), 'vapid'],
  ])('deletes nothing with %s', async (_name, arrange, key) => {
    arrange();
    await load(key).unregisterPushToken();
    expect(mockDeleteToken).not.toHaveBeenCalled();
  });

  it('does not block sign-out when the delete fails, and logs only in development', async () => {
    mockDeleteToken.mockRejectedValue(new Error('offline'));
    await expect(load('vapid').unregisterPushToken()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    setDevFlag(false);
    await load('vapid').unregisterPushToken();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
