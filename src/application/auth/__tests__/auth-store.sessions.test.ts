import type { StoreApi } from 'zustand/vanilla';
import { FakeAuthRepository } from '@application/__fixtures__/fake-auth-repository';
import { configureAuthStore } from '@application/auth/auth-store';
import { GetSessionUseCase } from '@application/auth/session/get-session-use-case';
import { GetStoredSessionUseCase } from '@application/auth/session/get-stored-session-use-case';
import { SignInUseCase } from '@application/auth/sign-in/sign-in-use-case';
import { RequestRegistrationUseCase } from '@application/auth/registration/request-registration-use-case';
import { VerifyRegistrationUseCase } from '@application/auth/registration/verify-registration-use-case';
import { VerifyRegistrationLinkUseCase } from '@application/auth/registration/verify-registration-link-use-case';
import { ResendRegistrationCodeUseCase } from '@application/auth/registration/resend-registration-code-use-case';
import { SignOutUseCase } from '@application/auth/session/sign-out-use-case';
import { SignInWithGoogleUseCase } from '@application/auth/sign-in/sign-in-with-google-use-case';
import { SignInWithAppleUseCase } from '@application/auth/sign-in/sign-in-with-apple-use-case';
import { RequestPasswordResetUseCase } from '@application/auth/password-reset/request-password-reset-use-case';
import { ResetPasswordUseCase } from '@application/auth/password-reset/reset-password-use-case';
import { UploadAvatarUseCase } from '@application/auth/profile/upload-avatar-use-case';
import { UpdateProfileUseCase } from '@application/auth/profile/update-profile-use-case';
import { DeleteAccountUseCase } from '@application/auth/session/delete-account-use-case';
import { LoadFavoritesUseCase } from '@application/favorites/load-favorites-use-case';
import { configureSavedRecipesStore } from '@application/recipes/saved/saved-recipes-store';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { AuthSessionEntity } from '@domain/auth/auth-session-entity';
import { UserEntity } from '@domain/auth/user-entity';
import { Email } from '@domain/common/email';
import type { SavedRecipesStore } from '@application/recipes/saved/saved-recipes-store-contract';
import { RequestCreatorTagUseCase } from '@application/creators/claim/request-creator-tag-use-case';
import { RemoveCreatorTagUseCase } from '@application/creators/claim/remove-creator-tag-use-case';
import { RefreshCreatorClaimUseCase } from '@application/creators/claim/refresh-creator-claim-use-case';
import { recipePageOf } from '@application/__fixtures__/recipe-page-of';

/** Fixed dates far from any real clock reading, so "valid" and "expired" never depend on when the test runs. */
const FUTURE = new Date('2099-01-01T00:00:00.000Z');
const PAST = new Date('2000-01-01T00:00:00.000Z');

const buildSession = (overrides: { expiresAt?: Date } = {}): AuthSessionEntity => {
  const email = Email.create('u@example.com');
  if (!email.ok) throw new Error();
  const user = UserEntity.create({ id: 'u1', email: email.value, displayName: 'U' });
  if (!user.ok) throw new Error();
  const session = AuthSessionEntity.create({
    id: 's1',
    accessToken: 'tok',
    expiresAt: overrides.expiresAt ?? FUTURE,
    user: user.value,
  });
  if (!session.ok) throw new Error();
  return session.value;
};

// Fake LoadFavoritesUseCase that always returns no favourites.
const fakeLoadFavorites = {
  execute: () => Promise.resolve(ok(recipePageOf([]))),
} as unknown as LoadFavoritesUseCase;


const neverLoadsFavorites = fakeLoadFavorites;

const makeStore = (
  repo: FakeAuthRepository,
  overrides: {
    savedRecipesStore?: StoreApi<SavedRecipesStore>;
    clearSessionCaches?: () => void;
    onSessionRestored?: () => void;
  } = {},
) => {
  const savedRecipesStore = overrides.savedRecipesStore ?? configureSavedRecipesStore({ loadFavoritesUseCase: neverLoadsFavorites });
  return configureAuthStore(depsOf(repo, savedRecipesStore, overrides));
};

const depsOf = (
  repo: FakeAuthRepository,
  savedRecipesStore: StoreApi<SavedRecipesStore>,
  overrides: { clearSessionCaches?: () => void; onSessionRestored?: () => void } = {},
) => {
  return {
    signIn: new SignInUseCase(repo),
    requestRegistration: new RequestRegistrationUseCase(repo),
    verifyRegistration: new VerifyRegistrationUseCase(repo),
    verifyRegistrationLink: new VerifyRegistrationLinkUseCase(repo),
    resendRegistrationCode: new ResendRegistrationCodeUseCase(repo),
    signOut: new SignOutUseCase(repo),
    getSession: new GetSessionUseCase(repo),
    getStoredSession: new GetStoredSessionUseCase(repo),
    loadFavorites: fakeLoadFavorites,
    savedRecipesStore,
    signInWithGoogle: new SignInWithGoogleUseCase(repo),
    signInWithApple: new SignInWithAppleUseCase(repo),
    requestPasswordReset: new RequestPasswordResetUseCase(repo),
    resetPassword: new ResetPasswordUseCase(repo),
    uploadAvatar: new UploadAvatarUseCase(repo),
    updateProfile: new UpdateProfileUseCase(repo),
    deleteAccount: new DeleteAccountUseCase(repo),
    requestCreatorTag: new RequestCreatorTagUseCase(repo),
    removeCreatorTag: new RemoveCreatorTagUseCase(repo),
    refreshCreatorClaim: new RefreshCreatorClaimUseCase(repo),
    clearSessionCaches:
      overrides.clearSessionCaches ??
      (() => savedRecipesStore.getState().setSaved(recipePageOf([]))),
    onSessionRestored: overrides.onSessionRestored ?? (() => undefined),
  };
};

const sessionOf = (id: string, expiresAt: Date): AuthSessionEntity => {
  const email = Email.create('u@example.com');
  if (!email.ok) throw new Error();
  const user = UserEntity.create({ id, email: email.value, displayName: 'U' });
  if (!user.ok) throw new Error();
  const session = AuthSessionEntity.create({ id: `s-${id}`, accessToken: 'tok', expiresAt, user: user.value });
  if (!session.ok) throw new Error();
  return session.value;
};
const flush = async (): Promise<void> => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
};
const userIdOf = (store: ReturnType<typeof makeStore>): string | null => {
  const s = store.getState().state;
  return s.status === 'authenticated' ? s.session.user.id : null;
};

describe('auth store: cold start', () => {
  it('falls back to the network session when the stored one cannot be read', async () => {
    const store = makeStore(new FakeAuthRepository({ storedSessionResult: fail(new NetworkFailure('disk')), currentSessionResult: ok(buildSession()) }));

    await store.getState().hydrate();

    expect(store.getState().state.status).toBe('authenticated');
  });

  it('is logged out when neither the stored nor the network session exists', async () => {
    const store = makeStore(new FakeAuthRepository({ storedSessionResult: fail(new NetworkFailure('disk')), currentSessionResult: fail(new NetworkFailure('offline')) }));

    await store.getState().hydrate();

    expect(store.getState().state.status).toBe('unauthenticated');
  });

  it('swaps in the renewed session when the server accepts an expired token', async () => {
    const expired = sessionOf('u1', PAST);
    const fresh = sessionOf('u1', FUTURE);
    let calls = 0;
    const repo = new (class extends FakeAuthRepository {
      override getStoredSession() { return Promise.resolve(ok(expired)); }
      override getCurrentSession() { calls += 1; return Promise.resolve(ok(fresh)); }
    })();
    const store = makeStore(repo);

    await store.getState().hydrate();
    await flush();

    const state = store.getState().state;
    expect(calls).toBeGreaterThan(0);
    expect(state.status === 'authenticated' && state.session.isExpired()).toBe(false);
  });

  it('stays signed in on the saved session when the renewal fails for a network reason', async () => {
    const expired = sessionOf('u1', PAST);
    const repo = new (class extends FakeAuthRepository {
      override getStoredSession() { return Promise.resolve(ok(expired)); }
      override getCurrentSession() { return Promise.resolve(fail(new NetworkFailure('offline'))); }
    })();
    const store = makeStore(repo);

    await store.getState().hydrate();
    await flush();

    expect(store.getState().state.status).toBe('authenticated');
  });

  it('stays signed in when the server says no session but the device still holds one', async () => {
    const expired = sessionOf('u1', PAST);
    const repo = new (class extends FakeAuthRepository {
      override getStoredSession() { return Promise.resolve(ok(expired)); }
      override getCurrentSession() { return Promise.resolve(ok(null)); }
    })();
    const store = makeStore(repo);

    await store.getState().hydrate();
    await flush();

    expect(store.getState().state.status).toBe('authenticated');
  });

  it('keeps the saved overlay empty when the favourites pre-load fails', async () => {
    const savedRecipesStore = configureSavedRecipesStore({ loadFavoritesUseCase: neverLoadsFavorites });
    const store = configureAuthStore({
      ...depsOf(new FakeAuthRepository({ storedSessionResult: ok(buildSession()) }), savedRecipesStore),
      loadFavorites: { execute: () => Promise.resolve(fail(new NetworkFailure('offline'))) } as unknown as LoadFavoritesUseCase,
    });

    await store.getState().hydrate();

    expect(store.getState().state.status).toBe('authenticated');
    expect(savedRecipesStore.getState().savedIds.size).toBe(0);
  });
});

describe('auth store: social sign-in', () => {
  it('signs in with Google and answers null', async () => {
    const store = makeStore(new FakeAuthRepository({ signInWithGoogleResult: ok(buildSession()) }));

    expect(await store.getState().signInWithGoogle()).toBeNull();
    expect(userIdOf(store)).toBe('u1');
  });

  it('returns to logged out with the failure when Google is refused', async () => {
    const store = makeStore(new FakeAuthRepository({ signInWithGoogleResult: fail(new NetworkFailure('offline')) }));

    expect(await store.getState().signInWithGoogle()).toBeInstanceOf(NetworkFailure);
    expect(store.getState().state.status).toBe('unauthenticated');
  });

  it('signs in with Apple and answers null', async () => {
    const store = makeStore(new FakeAuthRepository({ signInWithAppleResult: ok(buildSession()) }));

    expect(await store.getState().signInWithApple()).toBeNull();
    expect(userIdOf(store)).toBe('u1');
  });

  it('returns to logged out with the failure when Apple is refused', async () => {
    const store = makeStore(new FakeAuthRepository({ signInWithAppleResult: fail(new NetworkFailure('offline')) }));

    expect(await store.getState().signInWithApple()).toBeInstanceOf(NetworkFailure);
    expect(store.getState().state.status).toBe('unauthenticated');
  });
});

describe('auth store: a creator claim while nobody is signed in', () => {
  it('answers null for a claim that succeeded without touching the state', async () => {
    const store = makeStore(new FakeAuthRepository({ requestCreatorTagResult: ok(buildSession()) }));

    expect(await store.getState().requestCreatorTag({ platform: 'instagram', handle: '@chef.ada' })).toBeNull();
    expect(store.getState().state.status).toBe('idle');
  });

  it('answers the failure for a claim that was refused', async () => {
    const store = makeStore(new FakeAuthRepository({ requestCreatorTagResult: fail(new NetworkFailure('offline')) }));

    expect(await store.getState().requestCreatorTag({ platform: 'instagram', handle: '@chef.ada' })).toBeInstanceOf(NetworkFailure);
  });
});
