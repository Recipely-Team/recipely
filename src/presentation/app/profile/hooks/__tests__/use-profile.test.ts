/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (run: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(run, [run]),
}));
const mockAvatar = { pickAndUpload: jest.fn(async () => undefined), isUploading: false, uploadError: null as string | null, onDismissUploadError: jest.fn() };
jest.mock('@presentation/base/hooks/profile/use-avatar-upload', () => ({ useAvatarUpload: () => mockAvatar }));
let mockUser: unknown = null;
jest.mock('@presentation/base/hooks/auth/use-signed-in-user', () => ({ useSignedInUser: () => mockUser }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { failureToastMessage } from '@presentation/base/errors/failure-lookups';
import { t } from '@presentation/i18n';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useProfile } from '@presentation/app/profile/hooks/use-profile';

const userOf = (over: Record<string, unknown> = {}) => ({
  id: 'u1',
  displayName: 'Ayşe Yılmaz',
  email: { value: 'ayse.yilmaz@example.com' },
  photoUrl: 'https://cdn.example.com/a.webp',
  bio: '  Tatlı yapmayı severim  ',
  creatorClaims: { isCreator: true },
  ...over,
});

const mount = (profileState: unknown = { status: StoreStatus.Idle }, savedCount = 4) => {
  const load = jest.fn(async () => undefined);
  const refreshCreatorClaim = jest.fn(async () => undefined);
  const stores = {
    userProfileStore: createStore(() => ({ state: profileState, load })),
    authStore: createStore(() => ({ refreshCreatorClaim })),
    savedRecipesStore: createStore(() => ({ savedIds: new Set(Array.from({ length: savedCount }, (_, i) => `r${i}`)) })),
  };
  const hook = renderHookIn(useProfile, stores as unknown as Partial<ApplicationStores>);
  return { hook, load, refreshCreatorClaim };
};

describe('useProfile', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUser = userOf();
    mockAvatar.isUploading = false;
    mockAvatar.uploadError = null;
  });

  it('shows who the signed-in user is, with the handle taken from the email', () => {
    const { hook } = mount();

    expect(hook.current).toMatchObject({
      displayName: 'Ayşe Yılmaz',
      handle: 'ayse.yilmaz',
      bio: 'Tatlı yapmayı severim',
      isCreator: true,
      photoUri: 'https://cdn.example.com/a.webp',
    });
  });

  it('shows an empty profile, not a crash, while nobody is signed in', () => {
    mockUser = null;

    const { hook, load, refreshCreatorClaim } = mount();

    expect(hook.current).toMatchObject({ displayName: '', handle: '', bio: '', isCreator: false, photoUri: undefined });
    expect(load).not.toHaveBeenCalled();
    expect(refreshCreatorClaim).not.toHaveBeenCalled();
  });

  it('has no bio and no photo for a user who set neither', () => {
    mockUser = userOf({ bio: null, photoUrl: null });

    const { hook } = mount();

    expect(hook.current.bio).toBe('');
    expect(hook.current.photoUri).toBeUndefined();
  });

  it('loads the stats once for a signed-in user, and refreshes the creator badge when the page is focused', () => {
    const { load, refreshCreatorClaim } = mount();

    expect(load).toHaveBeenCalledWith('u1');
    expect(refreshCreatorClaim).toHaveBeenCalledTimes(1);
  });

  it('does not load the stats again once they are loading or loaded', () => {
    expect(mount({ status: StoreStatus.Loading }).load).not.toHaveBeenCalled();
    expect(mount({ status: StoreStatus.Loaded, profile: { recipeCount: 1, totalLikes: 2, totalViews: 3 } }).load).not.toHaveBeenCalled();
  });

  describe('stats', () => {
    it('are idle before the first load is asked for', () => {
      mockUser = null;

      expect(mount().hook.current.stats).toEqual({ status: StoreStatus.Idle });
    });

    it('are loading while the profile loads', () => {
      expect(mount({ status: StoreStatus.Loading }).hook.current.stats).toEqual({ status: StoreStatus.Loading });
    });

    it('carry the counts and the number of saved recipes once loaded', () => {
      const { hook } = mount({ status: StoreStatus.Loaded, profile: { recipeCount: 7, totalLikes: 21, totalViews: 340 } }, 4);

      expect(hook.current.stats).toEqual({ status: StoreStatus.Loaded, recipeCount: 7, totalLikes: 21, totalViews: 340, savedCount: 4 });
    });

    it('carry a message and a retry that loads again when the profile failed', () => {
      const failure = new NetworkFailure('offline');
      const { hook, load } = mount({ status: StoreStatus.Error, failure });
      load.mockClear();

      const stats = hook.current.stats;
      expect(stats.status).toBe(StoreStatus.Error);
      if (stats.status === StoreStatus.Error) {
        expect(stats.message).toBe(failureToastMessage(t(), failure));
        stats.onRetry();
      }

      expect(load).toHaveBeenCalledWith('u1');
    });

    it('cannot retry without a signed-in user', () => {
      mockUser = null;
      const { hook, load } = mount({ status: StoreStatus.Error, failure: new NetworkFailure('offline') });

      const stats = hook.current.stats;
      if (stats.status === StoreStatus.Error) stats.onRetry();

      expect(load).not.toHaveBeenCalled();
    });
  });

  it('starts the avatar upload and opens the editor on request', async () => {
    const { hook } = mount();

    await act(async () => hook.current.onPickAvatar());
    hook.current.onEditProfile();

    expect(mockAvatar.pickAndUpload).toHaveBeenCalled();
    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.editProfile);
  });

  it('passes the upload state through', () => {
    mockAvatar.isUploading = true;
    mockAvatar.uploadError = 'Yükleme başarısız';

    const { hook } = mount();
    hook.current.onDismissUploadError();

    expect(hook.current).toMatchObject({ isUploading: true, uploadError: 'Yükleme başarısız' });
    expect(mockAvatar.onDismissUploadError).toHaveBeenCalled();
  });
});
