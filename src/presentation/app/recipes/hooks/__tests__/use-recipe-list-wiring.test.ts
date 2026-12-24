/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, usePathname: () => '/recipes?tab=feed' }));
jest.mock('react-native-reanimated', () => ({ useReducedMotion: () => false }));

const mockLoader = {
  state: { status: 'loading' } as unknown,
  load: jest.fn(),
  reload: jest.fn(),
  loadMore: jest.fn(),
  onRefresh: jest.fn(),
  isPullRefreshing: false,
  isReloading: false,
};
jest.mock('@presentation/app/recipes/hooks/use-feed-loader', () => ({ useFeedLoader: () => mockLoader }));

const mockSearch = { search: '', setSearch: jest.fn(), clearSearch: jest.fn(), debouncedSearch: '', trimmedSearch: '', isSearching: false };
jest.mock('@presentation/app/recipes/hooks/use-feed-search', () => ({ useFeedSearch: () => mockSearch }));
jest.mock('@presentation/app/recipes/hooks/use-feed-grid', () => ({ useFeedGrid: () => ({ gridColumns: 2, gridCellMaxWidth: 300 }) }));

const mockScroll = { value: 0 };
const mockScrollY = { get: () => mockScroll.value, set: (v: number) => { mockScroll.value = v; } };
jest.mock('@presentation/app/recipes/hooks/use-feed-header-scroll', () => ({
  useFeedHeaderScroll: () => ({ scrollY: mockScrollY, headerTranslateY: { get: () => 0 }, scrollHandler: jest.fn() }),
}));

const mockLayout = { hasTopNavigation: true, isExpanded: false, width: 400, height: 800 };
jest.mock('@presentation/base/responsive/use-layout', () => ({ useLayout: () => mockLayout }));

const mockToggleSave = jest.fn();
jest.mock('@presentation/base/hooks/recipes/use-save-recipe', () => ({ useSaveRecipe: () => ({ toggleSave: mockToggleSave }) }));
jest.mock('@presentation/base/taxonomy/use-taxonomy-label', () => ({
  useTaxonomyLabel: () => ({ cuisineLabel: (key: string) => ({ name: `label:${key}`, emoji: '' }) }),
}));

const mockGate = { promptVisible: false, promptMessage: '', requestGate: jest.fn((run: () => void) => run()), closePrompt: jest.fn() };
jest.mock('@presentation/base/hooks/auth/use-guest-gate', () => ({ useGuestGate: () => mockGate }));
let mockUserId: string | null = null;
jest.mock('@presentation/base/hooks/auth/use-signed-in-user-id', () => ({ useSignedInUserId: () => mockUserId }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { fail, ok } from '@core/result/result-helpers';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { Difficulty } from '@domain/recipes/difficulty';
import { AssistantScrollDirection } from '@presentation/base/hooks/assistant/args/scrolling/assistant-scroll-direction';
import { RoutePaths } from '@presentation/base/constants';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { RecipeSheet } from '@presentation/app/recipes/model/recipe-sheet';
import { SortKey } from '@presentation/app/recipes/model/sorting/sort-key';
import { useRecipeList } from '@presentation/app/recipes/hooks/use-recipe-list';

const loaded = (over: Record<string, unknown> = {}) => ({
  status: StoreStatus.Loaded,
  recipes: [{ id: 'r1' }],
  query: '',
  hasMore: true,
  page: 1,
  total: 20,
  ...over,
});

const mount = () => {
  const setSaved = jest.fn();
  const savedRecipesStore = createStore(() => ({ setSaved }));
  const execute = jest.fn(async () => ok(['r1']) as unknown);
  const hook = renderHookIn(useRecipeList, { savedRecipesStore, loadFavoritesUseCase: { execute } } as unknown as Partial<ApplicationStores>);
  return { hook, setSaved, execute };
};

describe('useRecipeList wiring', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLoader.state = loaded();
    mockLoader.isReloading = false;
    mockSearch.search = '';
    mockSearch.debouncedSearch = '';
    mockSearch.trimmedSearch = '';
    mockLayout.hasTopNavigation = true;
    mockLayout.isExpanded = false;
    mockUserId = null;
    mockScroll.value = 0;
    mockGate.requestGate.mockImplementation((run: () => void) => run());
  });

  describe('the saved set on the wide grid', () => {
    it('hands the viewer saved recipes to the saved store', async () => {
      mockLayout.isExpanded = true;
      mockUserId = 'u1';

      const { setSaved } = mount();
      await act(async () => undefined);

      expect(setSaved).toHaveBeenCalledWith(['r1']);
    });

    it('leaves the saved store alone when the saved recipes could not be read', async () => {
      mockLayout.isExpanded = true;
      mockUserId = 'u1';
      const setSaved = jest.fn();
      const savedRecipesStore = createStore(() => ({ setSaved }));
      const execute = jest.fn(async () => fail(new NetworkFailure('offline')) as unknown);

      renderHookIn(useRecipeList, { savedRecipesStore, loadFavoritesUseCase: { execute } } as unknown as Partial<ApplicationStores>);
      await act(async () => undefined);

      expect(execute).toHaveBeenCalled();
      expect(setSaved).not.toHaveBeenCalled();
    });

    it('does not ask on a phone layout', async () => {
      mockUserId = 'u1';

      const { execute } = mount();
      await act(async () => undefined);

      expect(execute).not.toHaveBeenCalled();
    });
  });

  describe('opening and saving', () => {
    it('opens a recipe on its detail route', () => {
      const { hook } = mount();

      hook.current.onOpenRecipe('r7');

      expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.recipeDetail('r7'));
    });

    it('saves through the guest gate', () => {
      const { hook } = mount();

      hook.current.onToggleSave('r7');

      expect(mockToggleSave).toHaveBeenCalledWith('r7');
    });

    it('does not save while the guest gate holds the tap', () => {
      mockGate.requestGate.mockImplementation(() => undefined);
      const { hook } = mount();

      hook.current.onToggleSave('r7');

      expect(mockToggleSave).not.toHaveBeenCalled();
    });

    it('opens create, and create with the typed idea, through the gate', () => {
      const { hook } = mount();

      hook.current.onOpenCreate();
      hook.current.onCreateWithAi('mercimek çorbası');

      expect(mockRouter.push).toHaveBeenNthCalledWith(1, RoutePaths.createRecipe);
      expect(mockRouter.push).toHaveBeenNthCalledWith(2, { pathname: RoutePaths.createRecipe, params: { prompt: 'mercimek çorbası' } });
    });

    it('takes a guest to sign in and brings them back to where they were', () => {
      const { hook } = mount();

      hook.current.onGoToSignIn();

      expect(mockGate.closePrompt).toHaveBeenCalled();
      expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.loginWithRedirect('/recipes?tab=feed'));
    });
  });

  describe('filters', () => {
    it('reloads with the quick cuisine chip applied and counts it', () => {
      const { hook } = mount();

      act(() => hook.current.onToggleCuisineQuick('italian'));

      expect(mockLoader.reload).toHaveBeenCalledWith(expect.objectContaining({ cuisines: ['italian'] }));
      expect(hook.current.activeFilterCount).toBe(1);
      expect(hook.current.activeCuisineLabel).toBe('label:italian');
    });

    it('reloads for each direct setter the assistant uses and removes it again', () => {
      const { hook } = mount();

      act(() => hook.current.onToggleCategory('soup'));
      act(() => hook.current.onSetMaxTime(30));
      act(() => hook.current.onDifficultyChange(Difficulty.Hard));
      expect(hook.current.filters).toMatchObject({ categories: ['soup'], maxTime: 30, difficulties: [Difficulty.Hard] });

      act(() => hook.current.onRemoveCategory('soup'));
      act(() => hook.current.onRemoveMaxTime());
      act(() => hook.current.onRemoveDifficulty(Difficulty.Hard));
      expect(hook.current.filters).toMatchObject({ categories: [], maxTime: 0, difficulties: [] });
      expect(mockLoader.reload).toHaveBeenCalledTimes(6);
    });

    it('keeps the sort when filters are reset, and clears the search too on clear-all', () => {
      const { hook } = mount();
      act(() => hook.current.onChangeSort(SortKey.Time));
      act(() => hook.current.onToggleCategory('soup'));

      act(() => hook.current.onResetFilters());
      expect(mockLoader.reload).toHaveBeenLastCalledWith({ sort: expect.anything() });
      expect(hook.current.sortBy).toBe(SortKey.Time);

      act(() => hook.current.onClearAllFilters());
      expect(mockSearch.clearSearch).toHaveBeenCalled();
      expect(hook.current.activeFilterCount).toBe(0);
    });

    it('loads with the new sort at once', () => {
      const { hook } = mount();

      act(() => hook.current.onChangeSort(SortKey.Newest));

      expect(mockLoader.load).toHaveBeenCalledTimes(1);
      expect(hook.current.sortBy).toBe(SortKey.Newest);
    });
  });

  describe('the filter sheet', () => {
    it('opens on a copy of the applied filters, and closing discards edits', () => {
      const { hook } = mount();
      act(() => hook.current.onToggleCategory('soup'));

      act(() => hook.current.onOpenFilter());
      act(() => hook.current.onTogglePendingCuisine('italian'));
      act(() => hook.current.onTogglePendingCategory('dessert'));
      act(() => hook.current.onTogglePendingDifficulty(Difficulty.Easy));
      act(() => hook.current.onSetPendingMaxTime(45));

      expect(hook.current.sheetOpen).toBe(RecipeSheet.Filter);
      expect(hook.current.pendingFilters).toMatchObject({ cuisines: ['italian'], categories: ['soup', 'dessert'], maxTime: 45 });
      expect(hook.current.filters.cuisines).toEqual([]);

      act(() => hook.current.onCloseSheet());
      expect(hook.current.sheetOpen).toBeNull();
      expect(mockLoader.reload).toHaveBeenCalledTimes(1);
    });

    it('applies the pending filters but keeps the sort on a layout whose header owns sort', () => {
      const { hook } = mount();
      act(() => hook.current.onChangeSort(SortKey.Rating));
      act(() => hook.current.onOpenFilter());
      act(() => hook.current.onSelectPendingSort(SortKey.Newest));
      act(() => hook.current.onTogglePendingCuisine('italian'));

      act(() => hook.current.onApplyFilters());

      expect(hook.current.sortBy).toBe(SortKey.Rating);
      expect(hook.current.filters.cuisines).toEqual(['italian']);
      expect(hook.current.sheetOpen).toBeNull();
    });

    it('takes the sort picked in the sheet when the sheet owns sort', () => {
      mockLayout.hasTopNavigation = false;
      const { hook } = mount();
      act(() => hook.current.onOpenFilter());
      act(() => hook.current.onSelectPendingSort(SortKey.Newest));

      act(() => hook.current.onApplyFilters());

      expect(hook.current.sortBy).toBe(SortKey.Newest);
    });
  });

  describe('paging', () => {
    it('asks for the next page at the end of the list', () => {
      const { hook } = mount();

      hook.current.onEndReached();

      expect(mockLoader.loadMore).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['there is nothing more', loaded({ hasMore: false })],
      ['a page is already coming', loaded({ isLoadingMore: true })],
      ['the rows answer a different query', loaded({ query: 'old' })],
      ['the list has not loaded', { status: StoreStatus.Loading }],
    ])('does not ask for a page when %s', (_why, state) => {
      mockLoader.state = state;
      const { hook } = mount();

      hook.current.onEndReached();

      expect(mockLoader.loadMore).not.toHaveBeenCalled();
    });

    it('withholds rows that answer another query and says it is refetching', () => {
      mockLoader.state = loaded({ query: 'old' });
      mockSearch.trimmedSearch = 'new';

      const { hook } = mount();

      expect(hook.current.recipes).toEqual([]);
      expect(hook.current.isRefetching).toBe(true);
      expect(hook.current.isReloadingResults).toBe(true);
    });

    it('does not keep the spinner up for a refresh that failed', () => {
      mockLoader.state = loaded({ query: 'old', refreshFailure: new NetworkFailure('x') });
      mockSearch.trimmedSearch = 'new';

      expect(mount().hook.current.isRefetching).toBe(false);
    });
  });

  describe('the scroll the assistant drives', () => {
    const scrollEvent = (offset: number, content: number, viewport: number) =>
      ({ nativeEvent: { contentOffset: { y: offset }, contentSize: { height: content }, layoutMeasurement: { height: viewport } } }) as never;

    it('asks for more when the nested list scrolls near its end', () => {
      const { hook } = mount();

      hook.current.assistantScroll.onScroll(scrollEvent(900, 2000, 800));

      expect(mockScroll.value).toBe(900);
      expect(mockLoader.loadMore).toHaveBeenCalledTimes(1);
    });

    it('does not ask for more while far from the end', () => {
      const { hook } = mount();

      hook.current.assistantScroll.onScroll(scrollEvent(0, 10000, 800));

      expect(mockLoader.loadMore).not.toHaveBeenCalled();
    });

    it('reports a scroll as not done until a list is attached, then moves it', () => {
      const { hook } = mount();
      expect(hook.current.onAssistantScroll(AssistantScrollDirection.Down)).toBe(false);

      const scrollToOffset = jest.fn();
      hook.current.attachList({ scrollToOffset } as never);

      expect(hook.current.onAssistantScroll(AssistantScrollDirection.Down)).toBe(true);
      expect(scrollToOffset).toHaveBeenCalledWith({ offset: 680, animated: true });
    });

    it('attaches the list through the scroll props ref as well', () => {
      const { hook } = mount();
      const scrollTo = jest.fn();

      hook.current.assistantScroll.ref({ scrollTo } as never);
      hook.current.onAssistantScroll(AssistantScrollDirection.Top);

      expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: true });
    });
  });
});
