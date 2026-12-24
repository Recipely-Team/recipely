import { create } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';
import type { AuthStore } from '@application/auth/auth-store-contract';
import { StoreStatus } from '@application/store/store-status';
import { AuthSessionEntity } from '@domain/auth/auth-session-entity';
import type { UserEntity } from '@domain/auth/user-entity';

/** A fixed far-future expiry: the session is valid for the whole test whatever the clock says. */
const SESSION_EXPIRES_AT = new Date('2099-01-01T00:00:00.000Z');

/**
 * An auth store for a component test: signed in as `user`, or a guest for
 * `null`. Every action is a `jest.fn` answering "no failure" unless the test
 * overrides it.
 */
export const authStoreOf = (user: UserEntity | null, overrides: Partial<AuthStore> = {}): StoreApi<AuthStore> => {
  const session =
    user === null
      ? null
      : AuthSessionEntity.create({ id: 'session-1', accessToken: 'token', expiresAt: SESSION_EXPIRES_AT, user });
  if (session !== null && !session.ok) throw new Error('fixture session invalid');
  const noFailure = jest.fn(async () => null);
  return create<AuthStore>(() => ({
    state: session === null ? { status: StoreStatus.Unauthenticated } : { status: StoreStatus.Authenticated, session: session.value },
    signIn: noFailure,
    register: jest.fn(),
    verifyRegistration: noFailure,
    verifyRegistrationLink: noFailure,
    resendRegistrationCode: jest.fn(),
    signOut: noFailure,
    expireSession: jest.fn(async () => undefined),
    hydrate: jest.fn(async () => undefined),
    signInWithGoogle: noFailure,
    signInWithApple: noFailure,
    requestPasswordReset: noFailure,
    resetPassword: noFailure,
    uploadAvatar: noFailure,
    updateProfile: noFailure,
    deleteAccount: noFailure,
    requestCreatorTag: jest.fn(async () => null),
    removeCreatorTag: jest.fn(async () => null),
    refreshCreatorClaim: jest.fn(async () => null),
    ...overrides,
  }));
};
