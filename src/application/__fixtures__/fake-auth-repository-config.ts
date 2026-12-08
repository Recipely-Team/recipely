import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { AuthSessionEntity } from '@domain/auth/auth-session-entity';
import type { RegistrationChallenge } from '@domain/auth/registration-challenge';

export interface FakeAuthRepositoryConfig {
  signInResult?: Result<AuthSessionEntity, Failure>;
  requestRegistrationResult?: Result<RegistrationChallenge, Failure>;
  verifyRegistrationResult?: Result<AuthSessionEntity, Failure>;
  verifyRegistrationLinkResult?: Result<AuthSessionEntity, Failure>;
  resendRegistrationCodeResult?: Result<RegistrationChallenge, Failure>;
  signOutResult?: Result<void, Failure>;
  currentSessionResult?: Result<AuthSessionEntity | null, Failure>;
  /** What is saved on the device; defaults to nothing, so hydrate takes the network path. */
  storedSessionResult?: Result<AuthSessionEntity | null, Failure>;
  signInWithGoogleResult?: Result<AuthSessionEntity, Failure>;
  signInWithAppleResult?: Result<AuthSessionEntity, Failure>;
  uploadAvatarResult?: Result<AuthSessionEntity, Failure>;
  updateProfileResult?: Result<AuthSessionEntity, Failure>;
  deleteAccountResult?: Result<void, Failure>;
  requestCreatorTagResult?: Result<AuthSessionEntity, Failure>;
  removeCreatorTagResult?: Result<AuthSessionEntity, Failure>;
  refreshCreatorClaimResult?: Result<AuthSessionEntity, Failure>;
}
