import type { Container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import type { ApplicationStores } from '@application/di/application-stores';
import type { AuthRepositoryInterface } from '@domain/auth/auth-repository-interface';
import type { AccountRepositoryInterface } from '@domain/auth/account-repository-interface';
import type { CreatorClaimRepositoryInterface } from '@domain/auth/creator-claim-repository-interface';
import { SignInUseCase } from '@application/auth/sign-in/sign-in-use-case';
import { RequestRegistrationUseCase } from '@application/auth/registration/request-registration-use-case';
import { VerifyRegistrationUseCase } from '@application/auth/registration/verify-registration-use-case';
import { VerifyRegistrationLinkUseCase } from '@application/auth/registration/verify-registration-link-use-case';
import { ResendRegistrationCodeUseCase } from '@application/auth/registration/resend-registration-code-use-case';
import { SignOutUseCase } from '@application/auth/session/sign-out-use-case';
import { GetSessionUseCase } from '@application/auth/session/get-session-use-case';
import { GetStoredSessionUseCase } from '@application/auth/session/get-stored-session-use-case';
import { SignInWithGoogleUseCase } from '@application/auth/sign-in/sign-in-with-google-use-case';
import { SignInWithAppleUseCase } from '@application/auth/sign-in/sign-in-with-apple-use-case';
import { RequestPasswordResetUseCase } from '@application/auth/password-reset/request-password-reset-use-case';
import { ResetPasswordUseCase } from '@application/auth/password-reset/reset-password-use-case';
import { UploadAvatarUseCase } from '@application/auth/profile/upload-avatar-use-case';
import { UpdateProfileUseCase } from '@application/auth/profile/update-profile-use-case';
import { DeleteAccountUseCase } from '@application/auth/session/delete-account-use-case';
import { configureAuthStore } from '@application/auth/auth-store';
import { dietStore } from '@application/diet/diet-store';
import type { DeviceIdentityInterface } from '@domain/device/device-identity-interface';
import type { DeviceRepositoryInterface } from '@domain/device/device-repository-interface';
import { RecordDeviceUseCase } from '@application/device/record-device-use-case';
import { RequestCreatorTagUseCase } from '@application/creators/claim/request-creator-tag-use-case';
import { RemoveCreatorTagUseCase } from '@application/creators/claim/remove-creator-tag-use-case';
import { RefreshCreatorClaimUseCase } from '@application/creators/claim/refresh-creator-claim-use-case';
import { recordDeviceOnSessionRestore } from '@application/device/record-device-on-session-restore';

interface AuthCompositionDeps {
  readonly savedRecipesStore: ApplicationStores['savedRecipesStore'];
  readonly loadFavoritesUseCase: ApplicationStores['loadFavoritesUseCase'];
  readonly clearSessionCaches: () => void;
}

/**
 * **Auth composition** — the session store, built last because sign-out, account deletion
 * and session expiry wipe every user-scoped store through `clearSessionCaches`.
 */
export const registerAuth = (
  container: Container,
  { savedRecipesStore, loadFavoritesUseCase, clearSessionCaches }: AuthCompositionDeps,
): ApplicationStores['authStore'] => {
  const authRepo = container.resolve<AuthRepositoryInterface>(TOKENS.AuthRepository);
  const accountRepo = container.resolve<AccountRepositoryInterface>(TOKENS.AccountRepository);
  const claimRepo = container.resolve<CreatorClaimRepositoryInterface>(TOKENS.CreatorClaimRepository);
  const recordDevice = new RecordDeviceUseCase(
    container.resolve<DeviceIdentityInterface>(TOKENS.DeviceIdentity),
    container.resolve<DeviceRepositoryInterface>(TOKENS.DeviceRepository),
  );
  return configureAuthStore({
    signIn: new SignInUseCase(authRepo),
    signInWithGoogle: new SignInWithGoogleUseCase(authRepo),
    signInWithApple: new SignInWithAppleUseCase(authRepo),
    requestRegistration: new RequestRegistrationUseCase(authRepo),
    verifyRegistration: new VerifyRegistrationUseCase(authRepo),
    verifyRegistrationLink: new VerifyRegistrationLinkUseCase(authRepo),
    resendRegistrationCode: new ResendRegistrationCodeUseCase(authRepo),
    requestPasswordReset: new RequestPasswordResetUseCase(authRepo),
    resetPassword: new ResetPasswordUseCase(authRepo),
    getSession: new GetSessionUseCase(authRepo),
    getStoredSession: new GetStoredSessionUseCase(authRepo),
    signOut: new SignOutUseCase(authRepo),
    deleteAccount: new DeleteAccountUseCase(accountRepo),
    uploadAvatar: new UploadAvatarUseCase(accountRepo),
    updateProfile: new UpdateProfileUseCase(accountRepo),
    requestCreatorTag: new RequestCreatorTagUseCase(claimRepo),
    removeCreatorTag: new RemoveCreatorTagUseCase(claimRepo),
    refreshCreatorClaim: new RefreshCreatorClaimUseCase(claimRepo),
    loadFavorites: loadFavoritesUseCase,
    savedRecipesStore,
    clearSessionCaches,
    onAccountDeleted: (userId) => void dietStore.getState().forget(userId),
    onSessionRestored: recordDeviceOnSessionRestore(recordDevice),
  });
};
