import { FailureCodes } from '@shared-kernel/core';

// The provider is loaded in an isolated module registry, so its failure classes are not ours: compare codes.

type Provider = typeof import('@infrastructure/auth/social/social-auth-provider');

const SIGN_IN_CANCELLED = 'SIGN_IN_CANCELLED';

interface Fakes {
  google: {
    GoogleSignin: { configure: jest.Mock; hasPlayServices: jest.Mock; signOut: jest.Mock; signIn: jest.Mock };
    isSuccessResponse: (r: { type?: string }) => boolean;
    isErrorWithCode: (e: unknown) => boolean;
    statusCodes: { SIGN_IN_CANCELLED: string };
  };
  firebase: {
    getAuth: jest.Mock;
    signInWithCredential: jest.Mock;
    GoogleAuthProvider: { credential: jest.Mock };
    AppleAuthProvider: { credential: jest.Mock };
  };
  apple: { isAvailableAsync: jest.Mock; signInAsync: jest.Mock };
}

const freshFakes = (): Fakes => ({
  google: {
    GoogleSignin: {
      configure: jest.fn(),
      hasPlayServices: jest.fn(async () => true),
      signOut: jest.fn(async () => undefined),
      signIn: jest.fn(async () => ({ type: 'success', data: { idToken: 'google-id' } })),
    },
    isSuccessResponse: (r) => r.type === 'success',
    isErrorWithCode: (e) => typeof e === 'object' && e !== null && 'code' in e,
    statusCodes: { SIGN_IN_CANCELLED },
  },
  firebase: {
    getAuth: jest.fn(() => ({})),
    signInWithCredential: jest.fn(async () => ({ user: { getIdToken: async () => 'firebase-token' } })),
    GoogleAuthProvider: { credential: jest.fn((t: string) => ({ google: t })) },
    AppleAuthProvider: { credential: jest.fn((t: string, n: string) => ({ apple: t, n })) },
  },
  apple: {
    isAvailableAsync: jest.fn(async () => true),
    signInAsync: jest.fn(async () => ({ identityToken: 'apple-jwt' })),
  },
});

/** Loads the provider fresh, with the native modules replaced (or missing). */
const loadProvider = (fakes: Fakes, missing: ('google' | 'firebase')[] = []): Provider => {
  let provider: Provider | undefined;
  jest.isolateModules(() => {
    if (missing.includes('google')) {
      jest.doMock('@react-native-google-signin/google-signin', () => {
        throw new Error('TurboModule missing');
      });
    } else {
      jest.doMock('@react-native-google-signin/google-signin', () => fakes.google);
    }
    if (missing.includes('firebase')) {
      jest.doMock('@react-native-firebase/auth', () => {
        throw new Error('RNFBAppModule missing');
      });
    } else {
      jest.doMock('@react-native-firebase/auth', () => fakes.firebase);
    }
    jest.doMock('expo-apple-authentication', () => ({
      ...fakes.apple,
      AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
    }));
    jest.doMock('expo-crypto', () => ({
      getRandomBytes: () => new Uint8Array([1, 2, 3, 255]),
      digestStringAsync: async (_algo: string, raw: string) => `hash(${raw})`,
      CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    }));
    provider = require('@infrastructure/auth/social/social-auth-provider') as Provider;
  });
  if (provider === undefined) throw new Error('provider not loaded');
  return provider;
};

describe('acquireGoogleFirebaseToken', () => {
  it('returns the Firebase ID token after a successful Google sign-in', async () => {
    const fakes = freshFakes();

    const result = await loadProvider(fakes).acquireGoogleFirebaseToken();

    expect(result).toEqual({ ok: true, value: 'firebase-token' });
    expect(fakes.firebase.GoogleAuthProvider.credential).toHaveBeenCalledWith('google-id');
  });

  it('reports an unavailable build when the native Google module cannot load', async () => {
    const result = await loadProvider(freshFakes(), ['google']).acquireGoogleFirebaseToken();

    expect(!result.ok && result.failure.code.value).toBe(FailureCodes.unexpected.value);
  });

  it('reports an unavailable build when the Firebase module cannot load', async () => {
    const result = await loadProvider(freshFakes(), ['firebase']).acquireGoogleFirebaseToken();

    expect(!result.ok && result.failure.code.value).toBe(FailureCodes.unexpected.value);
  });

  it('configures Google once however many times the user signs in', async () => {
    const fakes = freshFakes();
    const provider = loadProvider(fakes);

    await provider.acquireGoogleFirebaseToken();
    await provider.acquireGoogleFirebaseToken();

    expect(fakes.google.GoogleSignin.configure).toHaveBeenCalledTimes(1);
  });

  it('still signs in when signing out of the previous Google session fails', async () => {
    const fakes = freshFakes();
    fakes.google.GoogleSignin.signOut.mockRejectedValue(new Error('no session'));

    const result = await loadProvider(fakes).acquireGoogleFirebaseToken();

    expect(result.ok).toBe(true);
  });

  it('is silent (cancelled) when the user dismisses the sheet with a non-success response', async () => {
    const fakes = freshFakes();
    fakes.google.GoogleSignin.signIn.mockResolvedValue({ type: 'cancelled' });

    const result = await loadProvider(fakes).acquireGoogleFirebaseToken();

    expect(!result.ok && result.failure.code.value).toBe(FailureCodes.cancelled.value);
  });

  it('is silent (cancelled) when the SDK throws the cancel status code', async () => {
    const fakes = freshFakes();
    fakes.google.GoogleSignin.signIn.mockRejectedValue({ code: SIGN_IN_CANCELLED });

    const result = await loadProvider(fakes).acquireGoogleFirebaseToken();

    expect(!result.ok && result.failure.code.value).toBe(FailureCodes.cancelled.value);
  });

  it('fails when Google answers without an ID token', async () => {
    const fakes = freshFakes();
    fakes.google.GoogleSignin.signIn.mockResolvedValue({ type: 'success', data: { idToken: null } });

    const result = await loadProvider(fakes).acquireGoogleFirebaseToken();

    expect(!result.ok && result.failure.code.value).toBe(FailureCodes.unexpected.value);
    expect(fakes.firebase.signInWithCredential).not.toHaveBeenCalled();
  });

  it('describes another SDK error with its code', async () => {
    const fakes = freshFakes();
    fakes.google.GoogleSignin.hasPlayServices.mockRejectedValue(Object.assign(new Error('outdated'), { code: 'PLAY_SERVICES_NOT_AVAILABLE' }));

    const result = await loadProvider(fakes).acquireGoogleFirebaseToken();

    expect(!result.ok && result.failure.message).toBe('PLAY_SERVICES_NOT_AVAILABLE: outdated');
  });

  it('fails without crashing when Firebase rejects the credential', async () => {
    const fakes = freshFakes();
    fakes.firebase.signInWithCredential.mockRejectedValue('network down');

    const result = await loadProvider(fakes).acquireGoogleFirebaseToken();

    expect(!result.ok && result.failure.code.value).toBe(FailureCodes.unexpected.value);
  });
});

describe('acquireAppleFirebaseToken', () => {
  it('returns the Firebase ID token and sends Apple the hashed nonce, Firebase the raw one', async () => {
    const fakes = freshFakes();

    const result = await loadProvider(fakes).acquireAppleFirebaseToken();

    expect(result).toEqual({ ok: true, value: 'firebase-token' });
    const raw = '010203ff';
    expect(fakes.apple.signInAsync).toHaveBeenCalledWith(expect.objectContaining({ nonce: `hash(${raw})` }));
    expect(fakes.firebase.AppleAuthProvider.credential).toHaveBeenCalledWith('apple-jwt', raw);
  });

  it('reports an unavailable build when Firebase cannot load', async () => {
    const result = await loadProvider(freshFakes(), ['firebase']).acquireAppleFirebaseToken();

    expect(!result.ok && result.failure.code.value).toBe(FailureCodes.unexpected.value);
  });

  it('fails when Apple sign-in is not available on this device', async () => {
    const fakes = freshFakes();
    fakes.apple.isAvailableAsync.mockResolvedValue(false);

    const result = await loadProvider(fakes).acquireAppleFirebaseToken();

    expect(!result.ok && result.failure.code.value).toBe(FailureCodes.unexpected.value);
    expect(fakes.apple.signInAsync).not.toHaveBeenCalled();
  });

  it('fails when Apple answers without an identity token', async () => {
    const fakes = freshFakes();
    fakes.apple.signInAsync.mockResolvedValue({ identityToken: null });

    const result = await loadProvider(fakes).acquireAppleFirebaseToken();

    expect(!result.ok && result.failure.code.value).toBe(FailureCodes.unexpected.value);
  });

  it('is silent (cancelled) when the user closes the Apple sheet', async () => {
    const fakes = freshFakes();
    fakes.apple.signInAsync.mockRejectedValue({ code: 'ERR_REQUEST_CANCELED' });

    const result = await loadProvider(fakes).acquireAppleFirebaseToken();

    expect(!result.ok && result.failure.code.value).toBe(FailureCodes.cancelled.value);
  });

  it('describes any other Apple error', async () => {
    const fakes = freshFakes();
    fakes.apple.signInAsync.mockRejectedValue(new Error('boom'));

    const result = await loadProvider(fakes).acquireAppleFirebaseToken();

    expect(!result.ok && result.failure.message).toBe('boom');
  });
});
