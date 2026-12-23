import { CancelledFailure, UnknownFailure } from '@core/failure';
import * as provider from '@infrastructure/auth/social/social-auth-provider.web';

const mockGetApp = jest.fn();
const mockPopup = jest.fn();
const mockAddScope = jest.fn();

jest.mock('@infrastructure/firebase/firebase-init', () => ({ getFirebaseApp: () => mockGetApp() }));
jest.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {},
  OAuthProvider: class {
    constructor(_id: string) {}
    addScope(scope: string): void {
      mockAddScope(scope);
    }
  },
  getAuth: (app: unknown) => app,
  signInWithPopup: (...args: unknown[]) => mockPopup(...args),
}));

describe.each([
  ['Google', provider.acquireGoogleFirebaseToken],
  ['Apple', provider.acquireAppleFirebaseToken],
] as const)('web %s sign-in', (_name, acquire) => {
  beforeEach(() => {
    mockGetApp.mockReset().mockReturnValue({ name: 'app' });
    mockPopup.mockReset().mockResolvedValue({ user: { getIdToken: async () => 'web-token' } });
    mockAddScope.mockReset();
  });

  it('returns the Firebase ID token from the popup', async () => {
    expect(await acquire()).toEqual({ ok: true, value: 'web-token' });
  });

  it('fails gracefully when the build has no Firebase web config', async () => {
    mockGetApp.mockReturnValue(null);

    const result = await acquire();

    expect(!result.ok && result.failure).toBeInstanceOf(UnknownFailure);
    expect(mockPopup).not.toHaveBeenCalled();
  });

  it.each(['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'])(
    'stays silent (cancelled) when the popup ends with %s',
    async (code) => {
      mockPopup.mockRejectedValue({ code });

      const result = await acquire();

      expect(!result.ok && result.failure).toBeInstanceOf(CancelledFailure);
    },
  );

  it('reports the popup error message otherwise', async () => {
    mockPopup.mockRejectedValue(new Error('blocked by browser'));

    const result = await acquire();

    expect(!result.ok && result.failure.message).toBe('blocked by browser');
  });

  it('falls back to a generic message when something that is not an Error is thrown', async () => {
    mockPopup.mockRejectedValue('weird');

    const result = await acquire();

    expect(!result.ok && result.failure).toBeInstanceOf(UnknownFailure);
  });
});

describe('web Apple sign-in scopes', () => {
  it('asks Apple for the scopes the app needs', async () => {
    mockGetApp.mockReturnValue({});
    mockPopup.mockResolvedValue({ user: { getIdToken: async () => 't' } });

    await provider.acquireAppleFirebaseToken();

    expect(mockAddScope).toHaveBeenCalled();
  });
});
