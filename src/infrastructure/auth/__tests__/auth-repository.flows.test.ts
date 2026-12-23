import { CancelledFailure, type Failure, NetworkFailure, UnauthorizedFailure, ValidationFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { AuthRepository } from '@infrastructure/auth/auth-repository';
import { ApiRoutes } from '@infrastructure/constants/api/api-routes';
import { FixedDeviceIdentity } from '@infrastructure/device/__fixtures__/fixed-device-identity';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';
import type { SecureTokenStorage } from '@infrastructure/storage/secure-token-storage';
import type { AuthSessionEntity } from '@domain/auth/auth-session-entity';

const mockGoogle = jest.fn();
const mockApple = jest.fn();
jest.mock('@infrastructure/auth/social/social-auth-provider', () => ({
  acquireGoogleFirebaseToken: () => mockGoogle(),
  acquireAppleFirebaseToken: () => mockApple(),
}));

const USER_DTO = { id: 'u1', email: 'u@example.com', displayName: 'Çiğdem', photoUrl: null, createdAt: '2026-01-01T00:00:00.000Z' };
const JWT = `x.${Buffer.from(JSON.stringify({ exp: 1924992000 })).toString('base64url')}.y`;
const SESSION_DTO = { token: JWT, refreshToken: 'rt-1', user: USER_DTO };

interface Call { url?: string | undefined; data?: unknown }

/** Answers by route; an unlisted route is a network failure. */
const apiWith = (routes: Record<string, Result<unknown, Failure>>) => {
  const calls: Call[] = [];
  const client = withHttpVerbs(jest.fn((config: Call) => {
    calls.push({ url: config.url, data: config.data });
    return Promise.resolve(routes[config.url ?? ''] ?? fail(new NetworkFailure('offline')));
  }));
  return { client, calls };
};

const storageWith = (over: Record<string, unknown> = {}) => {
  let saved: AuthSessionEntity | null = null;
  const storage = {
    loadSession: jest.fn(async () => ok(saved)),
    saveSession: jest.fn(async (s: AuthSessionEntity) => { saved = s; return ok(undefined); }),
    clear: jest.fn(async () => ok(undefined)),
    hasSignedInMarker: jest.fn(async () => false),
    ...over,
  };
  return storage as unknown as SecureTokenStorage & typeof storage;
};

const repoOf = (client: ReturnType<typeof apiWith>['client'], storage: SecureTokenStorage, cookie = false) =>
  new AuthRepository(client, storage, new FixedDeviceIdentity(), cookie);

describe('AuthRepository.signIn', () => {
  it('stores the session it opens and returns it', async () => {
    const { client, calls } = apiWith({ [ApiRoutes.auth.login]: ok(SESSION_DTO) });
    const storage = storageWith();

    const result = await repoOf(client, storage).signIn('u@example.com', 'pw');

    expect(result.ok && result.value.user.displayName).toBe('Çiğdem');
    expect(storage.saveSession).toHaveBeenCalledTimes(1);
    expect(calls[0]?.data).toEqual(expect.objectContaining({ email: 'u@example.com', password: 'pw', device: expect.anything() }));
  });

  it('returns the failure and stores nothing when the password is wrong', async () => {
    const { client } = apiWith({ [ApiRoutes.auth.login]: fail(new UnauthorizedFailure('bad')) });
    const storage = storageWith();

    const result = await repoOf(client, storage).signIn('u@example.com', 'nope');

    expect(!result.ok && result.failure).toBeInstanceOf(UnauthorizedFailure);
    expect(storage.saveSession).not.toHaveBeenCalled();
  });

  it('fails when the server answers a user the app cannot build', async () => {
    const { client } = apiWith({ [ApiRoutes.auth.login]: ok({ ...SESSION_DTO, user: { ...USER_DTO, email: 'not-an-email' } }) });
    const storage = storageWith();

    const result = await repoOf(client, storage).signIn('u@example.com', 'pw');

    expect(!result.ok && result.failure).toBeInstanceOf(ValidationFailure);
    expect(storage.saveSession).not.toHaveBeenCalled();
  });

  it('fails when the session cannot be saved on the device', async () => {
    const { client } = apiWith({ [ApiRoutes.auth.login]: ok(SESSION_DTO) });
    const storage = storageWith({ saveSession: jest.fn(async () => fail(new NetworkFailure('disk full'))) });

    const result = await repoOf(client, storage).signIn('u@example.com', 'pw');

    expect(result.ok).toBe(false);
  });
});

describe('AuthRepository registration', () => {
  it('turns the challenge into a countdown for the entered email', async () => {
    const { client, calls } = apiWith({ [ApiRoutes.auth.register]: ok({ message: 'sent', expiresInSeconds: 600 }) });

    const result = await repoOf(client, storageWith()).requestRegistration('u@example.com', 'pw', 'Ada');

    expect(result.ok && result.value).toEqual(expect.objectContaining({ email: 'u@example.com', expiresInSeconds: 600 }));
    expect(calls[0]?.data).toEqual({ email: 'u@example.com', password: 'pw', displayName: 'Ada' });
  });

  it('returns the failure when the email is already registered', async () => {
    const { client } = apiWith({ [ApiRoutes.auth.register]: fail(new ValidationFailure('taken')) });

    const result = await repoOf(client, storageWith()).requestRegistration('u@example.com', 'pw', 'Ada');

    expect(result.ok).toBe(false);
  });

  it('trims the code the user typed before verifying and signs them in', async () => {
    const { client, calls } = apiWith({ [ApiRoutes.auth.registerVerify]: ok(SESSION_DTO) });
    const storage = storageWith();

    const result = await repoOf(client, storage).verifyRegistration('u@example.com', ' 123456 ');

    expect(result.ok).toBe(true);
    expect(calls[0]?.data).toEqual(expect.objectContaining({ code: '123456' }));
  });

  it('returns the failure for a wrong code', async () => {
    const { client } = apiWith({ [ApiRoutes.auth.registerVerify]: fail(new ValidationFailure('wrong')) });

    expect((await repoOf(client, storageWith()).verifyRegistration('u@example.com', '000000')).ok).toBe(false);
  });

  it('signs in from the emailed link', async () => {
    const { client, calls } = apiWith({ [ApiRoutes.auth.registerVerifyLink]: ok(SESSION_DTO) });

    const result = await repoOf(client, storageWith()).verifyRegistrationLink('tok-1');

    expect(result.ok).toBe(true);
    expect(calls[0]?.data).toEqual(expect.objectContaining({ token: 'tok-1' }));
  });

  it('returns the failure for an expired link', async () => {
    const { client } = apiWith({ [ApiRoutes.auth.registerVerifyLink]: fail(new ValidationFailure('expired')) });

    expect((await repoOf(client, storageWith()).verifyRegistrationLink('old')).ok).toBe(false);
  });

  it('asks for a new code and keeps the email the server echoes', async () => {
    const { client } = apiWith({ [ApiRoutes.auth.registerResend]: ok({ message: 'sent', email: 'echo@example.com' }) });

    const result = await repoOf(client, storageWith()).resendRegistrationCode('u@example.com');

    expect(result.ok && result.value.email).toBe('echo@example.com');
  });

  it('returns the failure when a new code cannot be sent', async () => {
    const { client } = apiWith({});

    expect((await repoOf(client, storageWith()).resendRegistrationCode('u@example.com')).ok).toBe(false);
  });
});

describe('AuthRepository social sign-in', () => {
  beforeEach(() => {
    mockGoogle.mockReset().mockResolvedValue(ok('fb-token'));
    mockApple.mockReset().mockResolvedValue(ok('fb-token'));
  });

  it.each([['Google', 'signInWithGoogle'], ['Apple', 'signInWithApple']] as const)('%s: exchanges the Firebase token for a backend session', async (_n, method) => {
    const { client, calls } = apiWith({ [ApiRoutes.auth.social]: ok(SESSION_DTO) });

    const result = await repoOf(client, storageWith())[method]();

    expect(result.ok).toBe(true);
    expect(calls[0]?.data).toEqual(expect.objectContaining({ idToken: 'fb-token' }));
  });

  it.each([['Google', 'signInWithGoogle', mockGoogle], ['Apple', 'signInWithApple', mockApple]] as const)(
    '%s: a dismissed sheet reaches the caller as cancelled and never calls the backend',
    async (_n, method, provider) => {
      provider.mockResolvedValue(fail(new CancelledFailure('closed')));
      const { client, calls } = apiWith({});

      const result = await repoOf(client, storageWith())[method]();

      expect(!result.ok && result.failure).toBeInstanceOf(CancelledFailure);
      expect(calls).toEqual([]);
    },
  );

  it('returns the backend refusal of a social token', async () => {
    const { client } = apiWith({ [ApiRoutes.auth.social]: fail(new UnauthorizedFailure('bad token')) });

    expect((await repoOf(client, storageWith()).signInWithGoogle()).ok).toBe(false);
  });
});

describe('AuthRepository sign-out and stored session', () => {
  it('revokes the refresh token on the server, then forgets the session', async () => {
    const { client, calls } = apiWith({ [ApiRoutes.auth.login]: ok(SESSION_DTO), [ApiRoutes.auth.logout]: ok(undefined) });
    const storage = storageWith();
    const repo = repoOf(client, storage);
    await repo.signIn('u@example.com', 'pw');

    const result = await repo.signOut();

    expect(result.ok).toBe(true);
    expect(calls.map((c) => c.url)).toContain(ApiRoutes.auth.logout);
    expect(storage.clear).toHaveBeenCalledTimes(1);
  });

  it('signs out locally even when the server cannot be reached', async () => {
    const { client } = apiWith({ [ApiRoutes.auth.login]: ok(SESSION_DTO) });
    const storage = storageWith();
    const repo = repoOf(client, storage);
    await repo.signIn('u@example.com', 'pw');

    expect((await repo.signOut()).ok).toBe(true);
    expect(storage.clear).toHaveBeenCalled();
  });

  it('does not call the server when there is no refresh token to revoke', async () => {
    const { client, calls } = apiWith({});

    await repoOf(client, storageWith()).signOut();

    expect(calls).toEqual([]);
  });

  it('on the web revokes by cookie with an empty body', async () => {
    const { client, calls } = apiWith({ [ApiRoutes.auth.logout]: ok(undefined) });

    await repoOf(client, storageWith(), true).signOut();

    expect(calls[0]).toEqual({ url: ApiRoutes.auth.logout, data: {} });
  });

  it('reports a failure when the device cannot forget the session', async () => {
    const { client } = apiWith({});
    const storage = storageWith({ clear: jest.fn(async () => fail(new NetworkFailure('keychain'))) });

    expect((await repoOf(client, storage).signOut()).ok).toBe(false);
  });

  it('hands out the stored session as it is', async () => {
    const storage = storageWith();

    const result = await repoOf(apiWith({}).client, storage).getStoredSession();

    expect(result).toEqual({ ok: true, value: null });
  });
});

describe('AuthRepository.getCurrentSession', () => {
  it('answers a storage failure as it is', async () => {
    const storage = storageWith({ loadSession: jest.fn(async () => fail(new NetworkFailure('keychain'))) });

    expect((await repoOf(apiWith({}).client, storage).getCurrentSession()).ok).toBe(false);
  });

  it('answers no session without a request when nothing is stored (native)', async () => {
    const { client, calls } = apiWith({});

    const result = await repoOf(client, storageWith()).getCurrentSession();

    expect(result).toEqual({ ok: true, value: null });
    expect(calls).toEqual([]);
  });

  it('on the web restores a session from the cookie when the signed-in marker is set', async () => {
    const { client } = apiWith({ [ApiRoutes.auth.refresh]: ok(SESSION_DTO) });
    const storage = storageWith({ hasSignedInMarker: jest.fn(async () => true) });

    const result = await repoOf(client, storage, true).getCurrentSession();

    expect(result.ok && result.value?.id).toBe('u1');
  });

  it('on the web stays signed out without the marker', async () => {
    const { client, calls } = apiWith({});

    const result = await repoOf(client, storageWith(), true).getCurrentSession();

    expect(result).toEqual({ ok: true, value: null });
    expect(calls).toEqual([]);
  });

  it('on the web signs out when the cookie renewal is refused', async () => {
    jest.useFakeTimers();
    const { client } = apiWith({ [ApiRoutes.auth.refresh]: fail(new UnauthorizedFailure('gone')) });
    const storage = storageWith({ hasSignedInMarker: jest.fn(async () => true) });

    const pending = repoOf(client, storage, true).getCurrentSession();
    await jest.runAllTimersAsync();
    const result = await pending;
    jest.useRealTimers();

    expect(result).toEqual({ ok: true, value: null });
    expect(storage.clear).toHaveBeenCalled();
  });

  it('on the web retries a refused renewal once, since two tabs can race on the cookie', async () => {
    jest.useFakeTimers();
    const answers = [fail(new UnauthorizedFailure('raced')), ok(SESSION_DTO)];
    const client = withHttpVerbs(jest.fn(() => Promise.resolve(answers.shift())));
    const storage = storageWith({ hasSignedInMarker: jest.fn(async () => true) });

    const pending = repoOf(client, storage, true).getCurrentSession();
    await jest.runAllTimersAsync();
    const result = await pending;
    jest.useRealTimers();

    expect(result.ok && result.value?.id).toBe('u1');
  });
});

describe('AuthRepository.refreshSession edge cases', () => {
  it('is unauthorized when there is no refresh token to trade', async () => {
    const { client, calls } = apiWith({});

    const result = await repoOf(client, storageWith()).refreshSession();

    expect(!result.ok && result.failure).toBeInstanceOf(UnauthorizedFailure);
    expect(calls).toEqual([]);
  });

  it('is unauthorized when the stored session cannot be read', async () => {
    const storage = storageWith({ loadSession: jest.fn(async () => fail(new NetworkFailure('keychain'))) });

    expect((await repoOf(apiWith({}).client, storage).refreshSession()).ok).toBe(false);
  });

  it('refuses a session answer whose token is blank', async () => {
    const { client } = apiWith({ [ApiRoutes.auth.login]: ok({ ...SESSION_DTO, token: '' }) });
    const storage = storageWith();

    const result = await repoOf(client, storage).signIn('u@example.com', 'pw');

    expect(result.ok).toBe(false);
    expect(storage.saveSession).not.toHaveBeenCalled();
  });
});

describe('AuthRepository password reset', () => {
  it('requests a reset mail', async () => {
    const { client, calls } = apiWith({ [ApiRoutes.auth.forgotPassword]: ok(undefined) });

    const result = await repoOf(client, storageWith()).requestPasswordReset('u@example.com');

    expect(result.ok).toBe(true);
    expect(calls[0]?.data).toEqual({ email: 'u@example.com' });
  });

  it('returns the failure when the mail cannot be requested', async () => {
    expect((await repoOf(apiWith({}).client, storageWith()).requestPasswordReset('u@example.com')).ok).toBe(false);
  });

  it('sets the new password with the mailed token', async () => {
    const { client, calls } = apiWith({ [ApiRoutes.auth.resetPassword]: ok(undefined) });

    const result = await repoOf(client, storageWith()).resetPassword('tok', 'new-pw');

    expect(result.ok).toBe(true);
    expect(calls[0]?.data).toEqual({ token: 'tok', newPassword: 'new-pw' });
  });

  it('returns the failure for an expired reset token', async () => {
    const { client } = apiWith({ [ApiRoutes.auth.resetPassword]: fail(new ValidationFailure('expired')) });

    expect((await repoOf(client, storageWith()).resetPassword('old', 'pw')).ok).toBe(false);
  });
});
