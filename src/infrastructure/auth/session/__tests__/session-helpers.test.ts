import { NetworkFailure, UnauthorizedFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { AuthSessionEntity } from '@domain/auth/auth-session-entity';
import { UserEntity } from '@domain/auth/user-entity';
import { Email } from '@domain/common/email';
import { expiresAtFromToken } from '@infrastructure/auth/session/expires-at-from-token';
import { replaceSessionUser } from '@infrastructure/auth/session/replace-session-user';
import { signedInUser } from '@infrastructure/auth/session/signed-in-user';
import type { SecureTokenStorage } from '@infrastructure/storage/secure-token-storage';
import { pinClock } from '@core/__fixtures__/pin-clock';

const NOW = new Date('2026-06-15T12:00:00.000Z');

beforeEach(() => {
  pinClock(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});

const sessionOf = (userId = 'u1'): AuthSessionEntity => {
  const email = Email.create('u@example.com');
  if (!email.ok) throw new Error('email');
  const user = UserEntity.create({ id: userId, email: email.value, displayName: 'U' });
  if (!user.ok) throw new Error('user');
  const session = AuthSessionEntity.create({ id: userId, accessToken: 'a', expiresAt: new Date('2030-01-01'), user: user.value });
  if (!session.ok) throw new Error('session');
  return session.value;
};

/** A different user value (the update callbacks must return a new one for a write to happen). */
const renamed = (user: UserEntity, displayName: string) =>
  UserEntity.create({ id: user.id, email: user.email, displayName });

const storageOf = (load: () => ReturnType<SecureTokenStorage['loadSession']>, save?: () => ReturnType<SecureTokenStorage['saveSession']>) =>
  ({ loadSession: jest.fn(load), saveSession: jest.fn(save ?? (async () => ok(undefined))) }) as unknown as SecureTokenStorage;

describe('expiresAtFromToken', () => {
  const tokenWith = (claims: object): string => `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`;

  it('reads the exp claim as Unix seconds', () => {
    expect(expiresAtFromToken(tokenWith({ exp: 1924992000 })).toISOString()).toBe('2031-01-01T00:00:00.000Z');
  });

  it.each([
    ['a token that is not a JWT', 'garbage'],
    ['a token with no exp claim', tokenWith({ sub: 'u1' })],
    ['a token whose exp is text', tokenWith({ exp: 'soon' })],
  ])('falls back to about an hour from now for %s', (_label, token) => {
    const before = NOW.getTime();

    const at = expiresAtFromToken(token).getTime();

    expect(at).toBeGreaterThanOrEqual(before + 3_600_000 - 5);
    expect(at).toBeLessThanOrEqual(NOW.getTime() + 3_600_000 + 5);
  });
});

describe('signedInUser', () => {
  it('answers the user of the stored session', async () => {
    const result = await signedInUser(storageOf(async () => ok(sessionOf())));

    expect(result.ok && result.value.id).toBe('u1');
  });

  it('answers unauthorized when nobody is signed in', async () => {
    const result = await signedInUser(storageOf(async () => ok(null)));

    expect(!result.ok && result.failure).toBeInstanceOf(UnauthorizedFailure);
  });

  it('answers the storage failure when the session cannot be read', async () => {
    const result = await signedInUser(storageOf(async () => fail(new NetworkFailure('keychain'))));

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });
});

describe('replaceSessionUser', () => {
  it('saves the updated user into the stored session', async () => {
    const storage = storageOf(async () => ok(sessionOf()));

    const result = await replaceSessionUser(storage, 'u1', (user) => renamed(user, 'Ada'));

    expect(result.ok && result.value.user.displayName).toBe('Ada');
    expect(storage.saveSession).toHaveBeenCalledTimes(1);
  });

  it('does not write when the update changes nothing', async () => {
    const storage = storageOf(async () => ok(sessionOf()));

    const result = await replaceSessionUser(storage, 'u1', (user) => ok(user));

    expect(result.ok).toBe(true);
    expect(storage.saveSession).not.toHaveBeenCalled();
  });

  it('refuses when someone else signed in meanwhile', async () => {
    const storage = storageOf(async () => ok(sessionOf('u2')));

    const result = await replaceSessionUser(storage, 'u1', (user) => ok(user));

    expect(!result.ok && result.failure).toBeInstanceOf(UnauthorizedFailure);
  });

  it('refuses when the user signed out meanwhile', async () => {
    const result = await replaceSessionUser(storageOf(async () => ok(null)), 'u1', (user) => ok(user));

    expect(!result.ok && result.failure).toBeInstanceOf(UnauthorizedFailure);
  });

  it('answers the storage failure when the session cannot be read', async () => {
    const result = await replaceSessionUser(storageOf(async () => fail(new NetworkFailure('keychain'))), 'u1', (user) => ok(user));

    expect(result.ok).toBe(false);
  });

  it('returns the update refusal without saving', async () => {
    const storage = storageOf(async () => ok(sessionOf()));

    const result = await replaceSessionUser(storage, 'u1', () => fail(new NetworkFailure('no')));

    expect(result.ok).toBe(false);
    expect(storage.saveSession).not.toHaveBeenCalled();
  });

  it('returns the failure when the session cannot be rebuilt for the new user', async () => {
    const real = sessionOf();
    const stuck = { user: real.user, withUser: () => fail(new NetworkFailure('invalid')) } as unknown as AuthSessionEntity;
    const storage = storageOf(async () => ok(stuck));

    const result = await replaceSessionUser(storage, 'u1', (user) => renamed(user, 'Ada'));

    expect(result.ok).toBe(false);
    expect(storage.saveSession).not.toHaveBeenCalled();
  });

  it('answers the failure when the new session cannot be saved', async () => {
    const storage = storageOf(async () => ok(sessionOf()), async () => fail(new NetworkFailure('disk')));

    const result = await replaceSessionUser(storage, 'u1', (user) => renamed(user, 'Ada'));

    expect(result.ok).toBe(false);
  });
});
