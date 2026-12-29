/**
 * Contract test for the WEB Firebase bootstrap, imported by its explicit `.web`
 * path. The config is read from `EXPO_PUBLIC_FIREBASE_*` when the module loads, so
 * each test loads a fresh copy under the environment it names.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockIsDevBuild = false;
let mockExistingApps: object[] = [];
const mockInitializeApp = jest.fn((config: object) => ({ name: 'created', config }));
const mockSetEnabled = jest.fn();

jest.mock('firebase/app', () => ({
  getApps: () => mockExistingApps,
  initializeApp: (config: object) => mockInitializeApp(config) as unknown,
}));
jest.mock('@infrastructure/firebase/analytics-service', () => ({
  analyticsService: { setEnabled: (isEnabled: boolean) => mockSetEnabled(isEnabled) as unknown },
}));
jest.mock('@infrastructure/constants/app-variant', () => ({
  get IS_DEV_BUILD() {
    return mockIsDevBuild;
  },
}));

import { setDevFlag } from '@infrastructure/diagnostics/__fixtures__/set-dev-flag';
import { PROD_WEB_APP_DOMAIN } from '@infrastructure/constants/api/api-hosts';

type FirebaseInit = typeof import('@infrastructure/firebase/firebase-init.web');
const FULL_ENV = {
  EXPO_PUBLIC_FIREBASE_API_KEY: 'key',
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'project',
  EXPO_PUBLIC_FIREBASE_APP_ID: 'app-id',
};

/** A fresh module (its app handle starts empty) under exactly the given env vars. */
const load = (env: Record<string, string> = FULL_ENV): FirebaseInit => {
  const keys = Object.keys(FULL_ENV).concat(['EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID']);
  const saved = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  keys.forEach((key) => delete process.env[key]);
  Object.assign(process.env, env);
  let init!: FirebaseInit;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    init = require('@infrastructure/firebase/firebase-init.web') as FirebaseInit;
  });
  keys.forEach((key) => delete process.env[key]);
  Object.entries(saved).forEach(([key, value]) => {
    if (value !== undefined) process.env[key] = value;
  });
  return init;
};

describe('getFirebaseApp (web)', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockIsDevBuild = false;
    mockExistingApps = [];
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
    setDevFlag(true);
  });

  it('creates the app once from the env config and hands the same one to every caller', () => {
    const init = load();
    const first = init.getFirebaseApp();
    expect(init.getFirebaseApp()).toBe(first);
    expect(mockInitializeApp).toHaveBeenCalledTimes(1);
    expect(mockInitializeApp).toHaveBeenCalledWith(expect.objectContaining({ apiKey: 'key', projectId: 'project', appId: 'app-id' }));
  });

  it('reuses an app something else already initialised instead of initialising twice', () => {
    const existing = { name: 'existing' };
    mockExistingApps = [existing];
    expect(load().getFirebaseApp()).toBe(existing);
    expect(mockInitializeApp).not.toHaveBeenCalled();
  });

  it('shows users the branded domain in the Google account chooser on the production build', () => {
    load().getFirebaseApp();
    expect(mockInitializeApp).toHaveBeenCalledWith(expect.objectContaining({ authDomain: PROD_WEB_APP_DOMAIN }));
  });

  it('keeps the default Firebase auth domain on a dev build, whose site is not an authorized domain', () => {
    mockIsDevBuild = true;
    load().getFirebaseApp();
    expect(mockInitializeApp).toHaveBeenCalledWith(expect.objectContaining({ authDomain: 'recipely-c05fc.firebaseapp.com' }));
  });

  it.each(['EXPO_PUBLIC_FIREBASE_API_KEY', 'EXPO_PUBLIC_FIREBASE_PROJECT_ID', 'EXPO_PUBLIC_FIREBASE_APP_ID'])(
    'is null and warns in development when %s was not injected at build time',
    (missing) => {
      const env: Record<string, string> = { ...FULL_ENV };
      delete env[missing];
      expect(load(env).getFirebaseApp()).toBeNull();
      expect(mockInitializeApp).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledTimes(1);
    },
  );

  it('is null without a warning in a release build when the config is missing', () => {
    setDevFlag(false);
    expect(load({}).getFirebaseApp()).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('initFirebase (web)', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    mockIsDevBuild = false;
    mockExistingApps = [];
    mockSetEnabled.mockResolvedValue(undefined);
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
    setDevFlag(true);
  });

  it('never lets a development session write real screens into the live analytics property', async () => {
    await load().initFirebase();
    expect(mockSetEnabled).toHaveBeenCalledWith(false);
  });

  it('turns analytics collection on in a release build', async () => {
    setDevFlag(false);
    await load().initFirebase();
    expect(mockSetEnabled).toHaveBeenCalledWith(true);
  });

  it('does nothing when Firebase is not configured', async () => {
    await load({}).initFirebase();
    expect(mockSetEnabled).not.toHaveBeenCalled();
  });

  it('survives an analytics failure: the app still boots, with a warning only in development', async () => {
    mockSetEnabled.mockRejectedValue(new Error('blocked by an ad blocker'));
    await expect(load().initFirebase()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    setDevFlag(false);
    await load().initFirebase();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
