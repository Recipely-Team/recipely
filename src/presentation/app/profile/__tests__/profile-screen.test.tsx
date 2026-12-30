/**
 * Unit tests for `ProfileScreen`'s bio display.
 *
 * A beta tester reported that a bio saved via "Edit profile" never appears
 * anywhere on the profile screen. These tests lock in the fix: the bio
 * (sourced from `authStore`'s `session.user.bio`) renders when present, and
 * an inviting empty-state prompt (linking back to Edit profile) renders when
 * the bio is absent/blank — never an empty box.
 *
 * The heavy sibling widget (`ProfileSettingsSections`) and native-only
 * hooks (`useAvatarUpload`, `expo-router`) are stubbed so the test stays
 * focused on the identity block this screen renders directly.
 */

import type { ReactElement } from 'react';
import { act } from 'react-test-renderer';
import { create } from 'zustand';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { StoresProvider } from '@presentation/bootstrap/stores-context';
import { defaultChefStore } from '@presentation/base/test-support/default-chef-store';
import { freePremiumStore } from '@presentation/base/test-support/free-premium-store';
import type { ApplicationStores } from '@application/di/application-stores';
import { gamesStoreOf } from '@presentation/base/test-support/games-store-of';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { ProfileScreen } from '@presentation/app/profile';
import type { AuthStore } from '@application/auth/auth-store-contract';
import type { UserProfileStore } from '@application/user-profile/user-profile-store-contract';
import type { SavedRecipesStore } from '@application/recipes/saved/saved-recipes-store-contract';
import { AuthSessionEntity } from '@domain/auth/auth-session-entity';
import { UserEntity } from '@domain/auth/user-entity';
import { Email } from '@domain/common/email';
import { t } from '@presentation/i18n';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { ProfileWebCard } from '@presentation/app/profile/body/profile-web-card';
import { ProfileAppBar } from '@presentation/app/profile/body/profile-app-bar';
import { FeedbackDialog } from '@presentation/base/widgets/dialogs/feedback-dialog';
import { useAvatarUpload } from '@presentation/base/hooks/profile/use-avatar-upload';
import { instagramStoreOf } from '@presentation/base/test-support/instagram-store-of';

// The screen is rendered bare here, without a StoresProvider — these cover
// what it displays, not how it is wired. The assistant hook only registers
// actions, so stubbing it keeps that focus.
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-action', () => ({
  useAssistantAction: (): void => {},
}));


jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn(), replace: jest.fn() })),
  // Focus is mount here: the effect runs once, like the page opening.
  useFocusEffect: (callback: () => void) => {
    jest.requireActual<typeof import('react')>('react').useEffect(callback, [callback]);
  },
}));

jest.mock('@presentation/base/hooks/profile/use-avatar-upload', () => ({
  useAvatarUpload: jest.fn(() => ({ pickAndUpload: jest.fn(), isUploading: false, uploadError: null, onDismissUploadError: jest.fn() })),
}));

let mockWindowWidth = 390;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: (): { width: number; height: number } => ({ width: mockWindowWidth, height: 800 }),
}));

jest.mock('@presentation/app/profile/body/profile-shopping-list-row', () => ({
  ProfileShoppingListRow: () => null,
}));
jest.mock('@presentation/base/widgets/navigation/shopping-cart-button', () => ({
  ShoppingCartButton: () => null,
}));
jest.mock('@presentation/base/widgets/navigation/notifications-bell-button', () => ({
  NotificationsBellButton: (): null => null,
}));
jest.mock('@presentation/app/profile/body/profile-settings-sections', () => ({
  ProfileSettingsSections: () => null,
}));

// AppThemeProvider hydrates theme/preference from async storage on mount; let
// those promises settle inside each test so the resulting re-render can't fire
// after the Jest environment is torn down (it crashed isolated --findRelatedTests
// runs with "import after teardown" even though all assertions passed).
afterEach(async () => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
});

/** Unwraps a domain `Result`, throwing in-test if construction unexpectedly fails. */
const unwrap = <T,>(result: { ok: boolean; value?: T }): T => {
  if (!result.ok || result.value === undefined) {
    throw new Error('Test fixture construction failed');
  }
  return result.value;
};

/** Builds a real authenticated `AuthSessionEntity` whose user carries the given bio. */
const buildSession = (bio: string | undefined): AuthSessionEntity => {
  const email = unwrap(Email.create('cook@example.com'));
  const user = unwrap(UserEntity.create({ id: 'user-1', email, displayName: 'Ada Lovelace', bio }));
  return unwrap(
    AuthSessionEntity.create({
      id: 'session-1',
      accessToken: 'access-token',
      expiresAt: new Date('2030-01-01T00:00:00Z'),
      user,
    }),
  );
};

/** Builds an authStore whose session user carries the given bio. */
const makeAuthStore = (bio: string | undefined) =>
  create<AuthStore>(() => ({
    state: { status: 'authenticated', session: buildSession(bio) },
    signIn: jest.fn(),
    register: jest.fn(),
    verifyRegistration: jest.fn(),
    verifyRegistrationLink: jest.fn(),
    resendRegistrationCode: jest.fn(),
    signOut: jest.fn(),
    expireSession: jest.fn(),
    hydrate: jest.fn(),
    signInWithGoogle: jest.fn(),
    signInWithApple: jest.fn(),
    requestPasswordReset: jest.fn(),
    resetPassword: jest.fn(),
    uploadAvatar: jest.fn(),
    updateProfile: jest.fn(),
    deleteAccount: jest.fn(),
    requestCreatorTag: jest.fn(),
    removeCreatorTag: jest.fn(),
    refreshCreatorClaim: jest.fn(),
  }));

const makeUserProfileStore = () =>
  create<UserProfileStore>(() => ({
    state: { status: 'idle' },
    load: jest.fn(),
    reset: jest.fn(),
  }));

const makeSavedRecipesStore = () =>
  create<SavedRecipesStore>(() => ({
    saved: { status: 'idle' },
    savedIds: new Set<string>(),
    unsaves: 0, reread: jest.fn(),
    has: () => false,
    toggle: jest.fn(),
    addLocal: jest.fn(),
    removeLocal: jest.fn(),
    setSaved: jest.fn(),
    loadSaved: jest.fn(),
    loadMoreSaved: jest.fn(),
    clear: jest.fn(),
  }));

const renderProfile = (
  bio: string | undefined,
  authStore: ReturnType<typeof makeAuthStore> = makeAuthStore(bio),
  wrap: (screen: ReactElement) => ReactElement = (screen) => screen,
): ReturnType<typeof renderComponent> => {
  const stores = {
    authStore,
    userProfileStore: makeUserProfileStore(),
    savedRecipesStore: makeSavedRecipesStore(),
    instagramStore: instagramStoreOf().store,
    // The screen tells the assistant what it is showing, which is a real
    // registry call on mount — a bare object here crashes the render before
    // any of this file's assertions get to look at it.
    assistantActionRegistry: new AssistantActionRegistry(),
    chefStore: defaultChefStore(),
    premiumStore: freePremiumStore(),
    // The Games row asks its flag on mount; off here, so the row renders nothing.
    gamesStore: gamesStoreOf(),
  } as unknown as ApplicationStores;

  return renderComponent(
    <StoresProvider value={stores}>{wrap(<ProfileScreen />)}</StoresProvider>,
  );
};

describe('ProfileScreen — bio display', () => {
  it('renders the bio text when the signed-in user has one set', () => {
    const { root } = renderProfile('Home kitchen, small steps.');

    expect(textContent(root)).toContain('Home kitchen, small steps.');
  });

  it('does not show the empty-bio prompt when a bio is present', () => {
    const { root } = renderProfile('Home kitchen, small steps.');

    expect(textContent(root)).not.toContain(t().profile.addBioPrompt);
  });

  it('shows an inviting empty-state prompt instead of blank space when bio is undefined', () => {
    const { root } = renderProfile(undefined);

    expect(textContent(root)).toContain(t().profile.addBioPrompt);
  });

  it('shows the empty-state prompt when bio is a blank/whitespace-only string', () => {
    const { root } = renderProfile('   ');

    expect(textContent(root)).toContain(t().profile.addBioPrompt);
  });
});

describe('ProfileScreen — creator claim', () => {
  it('re-reads the claim when the page gains focus, so an approval shows here too', () => {
    const authStore = makeAuthStore(undefined);

    renderProfile(undefined, authStore);

    expect(authStore.getState().refreshCreatorClaim).toHaveBeenCalledTimes(1);
  });
});

describe('ProfileScreen — layout and avatar errors', () => {
  afterEach(() => {
    mockWindowWidth = 390;
  });

  it('shows the app bar and one column on a phone', () => {
    const { root } = renderProfile(undefined);

    expect(root.findAllByType(ProfileAppBar)).toHaveLength(1);
    expect(root.findAllByType(ProfileWebCard)).toHaveLength(0);
  });

  it('puts the identity in a side card and drops the app bar on a wide window', () => {
    mockWindowWidth = 1280;

    const { root } = renderProfile(undefined, undefined, (screen) => inLayout(screen));

    expect(root.findAllByType(ProfileWebCard)).toHaveLength(1);
    expect(root.findAllByType(ProfileAppBar)).toHaveLength(0);
  });

  it('keeps one column, still without an app bar, on a window wide enough for top navigation but too narrow for two columns', () => {
    mockWindowWidth = 860;

    const { root } = renderProfile(undefined, undefined, (screen) => inLayout(screen));

    expect(root.findAllByType(ProfileWebCard)).toHaveLength(0);
    expect(root.findAllByType(ProfileAppBar)).toHaveLength(0);
  });

  it('says why an avatar upload failed, and hides the dialog when nothing failed', () => {
    const onDismissUploadError = jest.fn();
    const quiet = renderProfile(undefined);
    expect(quiet.root.findByType(FeedbackDialog).props['visible']).toBe(false);

    jest.mocked(useAvatarUpload).mockReturnValueOnce({ pickAndUpload: jest.fn(), isUploading: false, uploadError: 'Photo too large', onDismissUploadError });
    const failed = renderProfile(undefined);

    const dialog = failed.root.findByType(FeedbackDialog);
    expect(dialog.props['visible']).toBe(true);
    expect(dialog.props['message']).toBe('Photo too large');
    act(() => (dialog.props['onPrimary'] as () => void)());
    expect(onDismissUploadError).toHaveBeenCalledTimes(1);
  });
});
