import { AuthSessionEntity } from '@domain/auth/auth-session-entity';
import { UserEntity } from '@domain/auth/user-entity';
import { Email } from '@domain/common/email';
import { setDevFlag } from '@infrastructure/diagnostics/__fixtures__/set-dev-flag';
import { FailureCodes } from '@shared-kernel/core';
import { SESSION_STORAGE_KEY, SIGNED_IN_MARKER_STORAGE_KEY } from '@infrastructure/constants/storage';

const mockStore = new Map<string, string>();
const mockBehaviour = { getThrows: false, setThrows: false, removeThrows: false, setFails: false, getFails: false };

jest.mock('@infrastructure/storage/secure-kv-store', () => ({
  secureKvStore: {
    read: async (key: string) => {
      if (mockBehaviour.getThrows) throw new Error('keychain locked');
      if (mockBehaviour.getFails) return { ok: false, failure: new Error('x') };
      return { ok: true, value: mockStore.get(key) ?? null };
    },
    write: async (key: string, value: string) => {
      if (mockBehaviour.setThrows) throw new Error('disk full');
      if (mockBehaviour.setFails) return { ok: false, failure: new Error('x') };
      mockStore.set(key, value);
      return { ok: true, value: undefined };
    },
    remove: async (key: string) => {
      if (mockBehaviour.removeThrows) throw new Error('cannot delete');
      mockStore.delete(key);
      return { ok: true, value: undefined };
    },
  },
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports -- must load after the mock
const { SecureTokenStorage } = require('@infrastructure/storage/secure-token-storage');

const sessionOf = (): AuthSessionEntity => {
  const email = Email.create('u@example.com');
  if (!email.ok) throw new Error('email');
  const user = UserEntity.create({ id: 'u1', email: email.value, displayName: 'Çiğdem' });
  if (!user.ok) throw new Error('user');
  const built = AuthSessionEntity.create({ id: 'u1', accessToken: 'jwt', refreshToken: 'rt', expiresAt: new Date('2030-01-01'), user: user.value });
  if (!built.ok) throw new Error('session');
  return built.value;
};

const stored = (over: Record<string, unknown> = {}, userOver: Record<string, unknown> = {}): string =>
  JSON.stringify({
    id: 'u1', accessToken: 'jwt', refreshToken: 'rt', expiresAt: '2030-01-01T00:00:00.000Z',
    user: { id: 'u1', email: 'u@example.com', displayName: 'U', photoUrl: null, ...userOver }, ...over,
  });

describe('SecureTokenStorage failures', () => {
  let consoleError: jest.SpyInstance;
  beforeEach(() => {
    mockStore.clear();
    Object.assign(mockBehaviour, { getThrows: false, setThrows: false, removeThrows: false, setFails: false, getFails: false });
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    consoleError.mockRestore();
    setDevFlag(true);
  });

  it('reports a failure, and still serves the session from memory, when the device cannot write it', async () => {
    mockBehaviour.setThrows = true;
    const storage = new SecureTokenStorage(true);

    const saved = await storage.saveSession(sessionOf());
    const loaded = await storage.loadSession();

    expect(!saved.ok && saved.failure.code).toBe(FailureCodes.unexpected);
    expect(loaded.ok && loaded.value?.id).toBe('u1');
  });

  it('reports a failed write and a failed read without logging to the console in a release build', async () => {
    setDevFlag(false);
    mockBehaviour.setThrows = true;
    mockBehaviour.getThrows = true;

    const saved = await new SecureTokenStorage(true).saveSession(sessionOf());
    const loaded = await new SecureTokenStorage(true).loadSession();

    expect([saved.ok, loaded.ok]).toEqual([false, false]);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('reports a failure when the stored session cannot be read', async () => {
    mockBehaviour.getThrows = true;

    const result = await new SecureTokenStorage(true).loadSession();

    expect(result.ok).toBe(false);
  });

  it('reads a read that returns a failure as nothing stored', async () => {
    mockBehaviour.getFails = true;

    expect(await new SecureTokenStorage(true).loadSession()).toEqual({ ok: true, value: null });
  });

  it('reports a failure for a stored session that is not JSON', async () => {
    mockStore.set(SESSION_STORAGE_KEY, '{oops');

    const result = await new SecureTokenStorage(true).loadSession();

    expect(!result.ok && result.failure.code).toBe(FailureCodes.validation);
  });

  it.each([
    ['an email that is not an email', stored({}, { email: 'nope' })],
    ['a user with no id', stored({}, { id: '' })],
    ['a session with no access token', stored({ accessToken: '' })],
  ])('reports a failure for %s', async (_label, raw) => {
    mockStore.set(SESSION_STORAGE_KEY, raw);

    expect((await new SecureTokenStorage(true).loadSession()).ok).toBe(false);
  });

  it('reads a session stored by the earliest build that kept one creator claim', async () => {
    mockStore.set(SESSION_STORAGE_KEY, stored({}, { creator: { platform: 'instagram', handle: 'chef', status: 'approved' } }));

    const result = await new SecureTokenStorage(true).loadSession();

    expect(result.ok && result.value?.user.creatorClaims.isEmpty).toBe(false);
  });

  it('reports a failure when the device cannot forget the session, but forgets it in memory', async () => {
    mockBehaviour.removeThrows = true;
    const storage = new SecureTokenStorage(true);
    await storage.saveSession(sessionOf());

    const cleared = await storage.clear();
    const loaded = await storage.loadSession();

    expect(cleared.ok).toBe(false);
    expect(loaded).toEqual({ ok: true, value: null });
  });

  it('on the web reports a failure when even the signed-in marker cannot be written', async () => {
    mockBehaviour.setFails = true;

    const result = await new SecureTokenStorage(false).saveSession(sessionOf());

    expect(result.ok).toBe(false);
  });

  it('on the web writes only the marker, never a token', async () => {
    await new SecureTokenStorage(false).saveSession(sessionOf());

    expect([...mockStore.keys()]).toEqual([SIGNED_IN_MARKER_STORAGE_KEY]);
    expect(await new SecureTokenStorage(false).hasSignedInMarker()).toBe(true);
  });

  it('knows no marker when the read fails', async () => {
    mockBehaviour.getFails = true;

    expect(await new SecureTokenStorage(false).hasSignedInMarker()).toBe(false);
  });
});
