/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn() };
let mockParams: { userId?: unknown } = { userId: 'u9' };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  usePathname: () => '/creators/u9',
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (run: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(run, [run]),
}));
const mockLayout = { isExpanded: false, width: 400 };
jest.mock('@presentation/base/responsive/use-layout', () => ({ useLayout: () => mockLayout }));
const mockToggleSave = jest.fn();
jest.mock('@presentation/base/hooks/recipes/use-save-recipe', () => ({ useSaveRecipe: () => ({ toggleSave: (id: string) => mockToggleSave(id) }) }));
const mockGate = { promptVisible: false, promptMessage: '', requestGate: jest.fn((run: () => void) => run()), closePrompt: jest.fn() };
jest.mock('@presentation/base/hooks/auth/use-guest-gate', () => ({ useGuestGate: () => mockGate }));
let mockViewerId: string | null = 'viewer';
jest.mock('@presentation/base/hooks/auth/use-signed-in-user-id', () => ({ useSignedInUserId: () => mockViewerId }));
const mockBack = jest.fn();
jest.mock('@presentation/app/creators/[userId]/hooks/use-creators-back', () => ({ useCreatorsBack: () => mockBack }));
jest.mock('@presentation/app/creators/[userId]/hooks/use-creator-block', () => ({ useCreatorBlock: (profile: unknown) => ({ profile }) }));
const mockShare = jest.fn();
jest.mock('@presentation/app/creators/[userId]/hooks/use-share-creator', () => ({ useShareCreator: () => mockShare }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useCreatorProfile } from '@presentation/app/creators/[userId]/hooks/use-creator-profile';

const PROFILE = { id: 'u9', displayName: 'Ayşe Usta', creatorTags: [{ platform: 'instagram', handle: 'ayseusta' }] };
const loaded = { status: StoreStatus.Loaded, viewed: { profile: PROFILE } };

const mount = (profileState: unknown = loaded, recipes: unknown = { status: StoreStatus.Loaded, items: [{ id: 'r1' }], total: 1 }) => {
  const actions = {
    open: jest.fn(async () => undefined),
    refresh: jest.fn(async () => undefined),
    loadMoreRecipes: jest.fn(async () => undefined),
    toggleFollow: jest.fn(async () => null as unknown),
  };
  const creatorProfileStore = createStore(() => ({ profileState, recipes, isFollowPending: false, ...actions }));
  const hook = renderHookIn(useCreatorProfile, { creatorProfileStore } as unknown as Partial<ApplicationStores>);
  return { hook, actions };
};

describe('useCreatorProfile', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { userId: 'u9' };
    mockViewerId = 'viewer';
    mockLayout.isExpanded = false;
    mockLayout.width = 400;
    mockGate.requestGate.mockImplementation((run: () => void) => run());
  });

  describe('opening', () => {
    it('opens the creator named in the link when the page is focused', () => {
      const { actions, hook } = mount();

      expect(actions.open).toHaveBeenCalledWith('u9');
      expect(hook.current.recipes).toEqual([{ id: 'r1' }]);
    });

    it.each([[{}], [{ userId: 42 }]])('opens nothing when the link carries no usable creator (%p)', (params) => {
      mockParams = params;

      const { actions } = mount();

      expect(actions.open).not.toHaveBeenCalled();
    });
  });

  describe('whose profile it is', () => {
    it('knows the signed-in viewer is looking at their own profile, even when the link was a handle', () => {
      mockParams = { userId: 'ayseusta' };
      mockViewerId = 'u9';

      expect(mount().hook.current.isOwnProfile).toBe(true);
    });

    it.each([
      ['another creator', 'viewer', loaded],
      ['a guest', null, loaded],
      ['a profile that has not loaded', 'u9', { status: StoreStatus.Loading }],
    ])('is not own for %s', (_name, viewer, state) => {
      mockViewerId = viewer;

      expect(mount(state).hook.current.isOwnProfile).toBe(false);
    });
  });

  describe('grid', () => {
    it('shows two columns on a phone', () => {
      expect(mount().hook.current.gridColumns).toBe(2);
    });

    it('keeps the grid the same on any window wider than the page, and never below the phone count', () => {
      mockLayout.isExpanded = true;
      mockLayout.width = 4000;
      const wide = mount().hook.current.gridColumns;
      mockLayout.width = 3000;
      const wider = mount().hook.current.gridColumns;
      mockLayout.width = 300;
      const narrow = mount().hook.current.gridColumns;

      expect(wide).toBe(wider);
      expect(narrow).toBe(2);
    });
  });

  describe('actions', () => {
    it('saves a recipe through the guest gate', () => {
      const { hook } = mount();

      hook.current.onToggleSave('r1');

      expect(mockToggleSave).toHaveBeenCalledWith('r1');
    });

    it('does not save while the gate holds a guest', () => {
      mockGate.requestGate.mockImplementation(() => undefined);
      const { hook } = mount();

      hook.current.onToggleSave('r1');

      expect(mockToggleSave).not.toHaveBeenCalled();
    });

    it('follows, and stays quiet when it worked', async () => {
      const { hook, actions } = mount();

      await act(async () => hook.current.onToggleFollow());

      expect(actions.toggleFollow).toHaveBeenCalled();
      expect(showErrorToast).not.toHaveBeenCalled();
    });

    it('tells the user when the follow failed', async () => {
      const failure = new NetworkFailure('offline');
      const { hook, actions } = mount();
      actions.toggleFollow.mockResolvedValue(failure);

      await act(async () => hook.current.onToggleFollow());

      expect(showErrorToast).toHaveBeenCalledWith(failure);
    });

    it('shows the pull-to-refresh spinner until the refresh settles', async () => {
      let finish: () => void = () => undefined;
      const { hook, actions } = mount();
      actions.refresh.mockImplementation(() => new Promise<undefined>((resolve) => { finish = () => resolve(undefined); }));

      act(() => hook.current.onRefresh());
      expect(hook.current.isPullRefreshing).toBe(true);
      await act(async () => finish());

      expect(hook.current.isPullRefreshing).toBe(false);
    });

    it('loads the next page of recipes at the end of the list', () => {
      const { hook, actions } = mount();

      hook.current.onEndReached();

      expect(actions.loadMoreRecipes).toHaveBeenCalled();
    });

    it('opens a recipe with its id encoded', () => {
      const { hook } = mount();

      hook.current.onOpenRecipe('a/b');

      expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.recipeDetail('a%2Fb'));
    });

    it('shares the creator by their handle once loaded, and by nothing before', () => {
      mount({ status: StoreStatus.Loading }).hook.current.onShare();
      expect(mockShare).not.toHaveBeenCalled();

      mount().hook.current.onShare();
      expect(mockShare).toHaveBeenCalledWith('ayseusta', 'Ayşe Usta');
    });

    it('takes a guest to sign in and brings them back here', () => {
      const { hook } = mount();

      hook.current.onGoToSignIn();

      expect(mockGate.closePrompt).toHaveBeenCalled();
      expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.loginWithRedirect('/creators/u9'));
    });
  });

  it('formats counts compactly in the app language', () => {
    expect(mount().hook.current.formatCount(1500)).toMatch(/1[.,]5/);
  });
});
