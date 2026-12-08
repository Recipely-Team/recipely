import { type Failure, UnknownFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import type { AuthSessionEntity } from '@domain/auth/auth-session-entity';
import type { RegistrationChallenge } from '@domain/auth/registration-challenge';
import type { AuthRepositoryInterface } from '@domain/auth/auth-repository-interface';
import type { AccountRepositoryInterface } from '@domain/auth/account-repository-interface';
import type { CreatorClaimRepositoryInterface } from '@domain/auth/creator-claim-repository-interface';
import type { FakeAuthRepositoryConfig } from '@application/__fixtures__/fake-auth-repository-config';
import type { CreatorTag } from '@domain/creators/creator-tag';
import type { CreatorPlatformType } from '@domain/creators/creator-platform';

/**
 * In-memory test double for the three user ports (`AuthRepositoryInterface`,
 * `AccountRepositoryInterface`, `CreatorClaimRepositoryInterface`), so one
 * configured fake can stand behind all of them. Each method returns the
 * pre-configured `Result` from `FakeAuthRepositoryConfig`, defaulting to an
 * `UnknownFailure` (sign-in/up) or `ok(null)` (session) when not configured.
 */
export class FakeAuthRepository
  implements AuthRepositoryInterface, AccountRepositoryInterface, CreatorClaimRepositoryInterface
{
  constructor(private readonly config: FakeAuthRepositoryConfig = {}) {}

  signIn(_email: string, _password: string): Promise<Result<AuthSessionEntity, Failure>> {
    return Promise.resolve(
      this.config.signInResult ?? fail(new UnknownFailure('not configured')),
    );
  }

  requestRegistration(
    _email: string,
    _password: string,
    _displayName: string,
  ): Promise<Result<RegistrationChallenge, Failure>> {
    return Promise.resolve(
      this.config.requestRegistrationResult ?? fail(new UnknownFailure('not configured')),
    );
  }

  verifyRegistration(_email: string, _code: string): Promise<Result<AuthSessionEntity, Failure>> {
    return Promise.resolve(
      this.config.verifyRegistrationResult ?? fail(new UnknownFailure('not configured')),
    );
  }

  verifyRegistrationLink(_token: string): Promise<Result<AuthSessionEntity, Failure>> {
    return Promise.resolve(
      this.config.verifyRegistrationLinkResult ?? fail(new UnknownFailure('not configured')),
    );
  }

  resendRegistrationCode(_email: string): Promise<Result<RegistrationChallenge, Failure>> {
    return Promise.resolve(
      this.config.resendRegistrationCodeResult ?? fail(new UnknownFailure('not configured')),
    );
  }

  signOut(): Promise<Result<void, Failure>> {
    return Promise.resolve(this.config.signOutResult ?? ok(undefined));
  }

  getCurrentSession(): Promise<Result<AuthSessionEntity | null, Failure>> {
    return Promise.resolve(this.config.currentSessionResult ?? ok(null));
  }

  getStoredSession(): Promise<Result<AuthSessionEntity | null, Failure>> {
    return Promise.resolve(this.config.storedSessionResult ?? ok(null));
  }

  signInWithGoogle(): Promise<Result<AuthSessionEntity, Failure>> {
    return Promise.resolve(
      this.config.signInWithGoogleResult ?? fail(new UnknownFailure('not configured')),
    );
  }

  signInWithApple(): Promise<Result<AuthSessionEntity, Failure>> {
    return Promise.resolve(
      this.config.signInWithAppleResult ?? fail(new UnknownFailure('not configured')),
    );
  }

  requestPasswordReset(_email: string): Promise<Result<void, Failure>> {
    return Promise.resolve(ok(undefined));
  }

  resetPassword(_token: string, _newPassword: string): Promise<Result<void, Failure>> {
    return Promise.resolve(ok(undefined));
  }

  uploadAvatar(
    _fileUri: string,
    _fileName: string,
    _mimeType: string,
  ): Promise<Result<AuthSessionEntity, Failure>> {
    return Promise.resolve(
      this.config.uploadAvatarResult ?? fail(new UnknownFailure('not configured')),
    );
  }

  updateProfile(_input: {
    displayName?: string;
    bio?: string;
  }): Promise<Result<AuthSessionEntity, Failure>> {
    return Promise.resolve(
      this.config.updateProfileResult ?? fail(new UnknownFailure('not configured')),
    );
  }

  deleteAccount(): Promise<Result<void, Failure>> {
    return Promise.resolve(this.config.deleteAccountResult ?? ok(undefined));
  }

  requestCreatorTag(_tag: CreatorTag): Promise<Result<AuthSessionEntity, Failure>> {
    return Promise.resolve(
      this.config.requestCreatorTagResult ?? fail(new UnknownFailure('not configured')),
    );
  }

  /** Every platform `removeCreatorTag` was asked to clear, in order. */
  readonly removedPlatforms: CreatorPlatformType[] = [];

  removeCreatorTag(platform: CreatorPlatformType): Promise<Result<AuthSessionEntity, Failure>> {
    this.removedPlatforms.push(platform);
    return Promise.resolve(
      this.config.removeCreatorTagResult ?? fail(new UnknownFailure('not configured')),
    );
  }

  refreshCreatorClaim(): Promise<Result<AuthSessionEntity, Failure>> {
    return Promise.resolve(
      this.config.refreshCreatorClaimResult ?? fail(new UnknownFailure('not configured')),
    );
  }
}
