/**
 * The My Recipes screen: which tab it opens on, which list it hands the shown
 * tab, how a failed load and the draft actions reach the router and the toast,
 * and which header and tab bar the shell gets. Children are stand-ins that
 * record their props; the stores are real zustand stores in loaded states.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
import type { MyRecipesListProps } from '@presentation/app/my-recipes/body/my-recipes-list';

const mockList: { props: MyRecipesListProps | null } = { props: null };
const mockSeen: Record<string, Record<string, unknown> | undefined> = {};
const mockRouter = { push: jest.fn(), replace: jest.fn() };
let mockTabParam: string | undefined;
const mockToast = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: jest.fn(),
  useLocalSearchParams: () => ({ tab: mockTabParam }),
}));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: (failure: unknown) => mockToast(failure) }));
jest.mock('@presentation/app/my-recipes/body/my-recipes-list', () => ({
  MyRecipesList: (props: MyRecipesListProps) => {
    mockList.props = props;
    return null;
  },
}));
const stand = (name: string) => (props: Record<string, unknown>): null => {
  mockSeen[name] = props;
  return null;
};
jest.mock('@presentation/app/my-recipes/body/my-recipes-header', () => ({ MyRecipesHeader: (p: Record<string, unknown>) => stand('header')(p) }));
jest.mock('@presentation/app/my-recipes/body/my-recipes-tabs', () => ({ MyRecipesTabs: (p: Record<string, unknown>) => stand('tabs')(p) }));
jest.mock('@presentation/app/my-recipes/body/web-my-recipes-header', () => ({ WebMyRecipesHeader: (p: Record<string, unknown>) => stand('webHeader')(p) }));
jest.mock('@presentation/app/my-recipes/body/web-my-recipes-tabs', () => ({ WebMyRecipesTabs: (p: Record<string, unknown>) => stand('webTabs')(p) }));
jest.mock('@presentation/app/my-recipes/body/collection-strip', () => ({ CollectionStrip: (p: Record<string, unknown>) => stand('strip')(p) }));
jest.mock('@presentation/app/my-recipes/hooks/use-my-recipes-refresh', () => ({
  useMyRecipesRefresh: () => ({ isRefreshing: false, onRefresh: jest.fn() }),
}));
jest.mock('@presentation/base/hooks/recipes/use-save-recipe', () => ({
  useSaveRecipe: () => ({ isSaved: () => false, toggleSave: jest.fn(async () => undefined) }),
}));

import { act } from 'react-test-renderer';
import { create } from 'zustand';
import { NetworkFailure } from '@core/failure/kinds/network-failure';
import { fail, ok } from '@core/result/result-helpers';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';
import { recipeListSearchStoreOf } from '@application/__fixtures__/recipe-list-search-store-of';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { MyRecipesScreen } from '@presentation/app/my-recipes/index';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByText, renderComponent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';
import { RoutePaths } from '@presentation/base/constants';

const loaded = (items: unknown[]) => ({ status: StoreStatus.Loaded, items, page: 1, total: items.length, hasMore: false, isLoadingMore: false, moreFailure: null });
const empty = loaded([]);

interface Setup {
  saved?: unknown;
  liked?: unknown;
  mine?: unknown;
  drafts?: unknown;
  deleteDraft?: jest.Mock;
  wide?: boolean;
}

const mount = (setup: Setup = {}) => {
  const deleteDraft = setup.deleteDraft ?? jest.fn(async () => ok(undefined));
  const stores = {
    authStore: authStoreOf(null),
    likesStore: create(() => ({ byRecipe: {}, setLiked: jest.fn() })),
    favoritesStore: create(() => ({ addFavorite: jest.fn(), removeFavorite: jest.fn() })),
    recipeListSearchStore: recipeListSearchStoreOf(),
    savedRecipesStore: create(() => ({ saved: setup.saved ?? empty, savedIds: new Set<string>(), loadSaved: jest.fn() })),
    likedRecipesStore: create(() => ({ liked: setup.liked ?? empty, loadLiked: jest.fn() })),
    myRecipesStore: create(() => ({ mine: setup.mine ?? empty, loadMine: jest.fn() })),
    draftsStore: create(() => ({ drafts: setup.drafts ?? empty, loadDrafts: jest.fn(), loadMoreDrafts: jest.fn(), deleteDraft })),
  } as unknown as Partial<ApplicationStores>;
  const element = setup.wide === true ? inLayout(<MyRecipesScreen />) : <MyRecipesScreen />;
  return { ...renderComponent(element, stores), deleteDraft };
};

beforeEach(() => {
  jest.clearAllMocks();
  mockList.props = null;
  for (const key of Object.keys(mockSeen)) delete mockSeen[key];
  mockTabParam = undefined;
});

describe('MyRecipesScreen', () => {
  it('opens on Saved by default with the collection strip as the list header', () => {
    mount({ saved: loaded([recipeSummaryOf('s1')]) });

    expect(mockSeen['tabs']?.['active']).toBe('saved');
    expect(mockList.props?.tab).toBe('saved');
    expect(mockList.props?.items).toHaveLength(1);
    expect(mockList.props?.header).not.toBeNull();
  });

  it.each([
    ['liked', { liked: loaded([recipeSummaryOf('l1'), recipeSummaryOf('l2')]) }, 2],
    ['created', { mine: loaded([recipeSummaryOf('c1')]) }, 1],
  ])('shows the %s list on its tab, with no collection strip', (tab, setup, count) => {
    mockTabParam = tab;
    mount(setup);

    expect(mockList.props?.tab).toBe(tab);
    expect(mockList.props?.items).toHaveLength(count);
    expect(mockList.props?.header).toBeNull();
  });

  it('searches inside the tab: the rows become the search, the collections step aside, the counts stay', () => {
    const { root } = mount({ saved: loaded([recipeSummaryOf('s1')]) });
    const field = root.find((node) => node.props['placeholder'] === t().myRecipes.searchPlaceholder && typeof node.props['onChangeText'] === 'function');

    act(() => (field.props['onChangeText'] as (text: string) => void)('chicken'));

    expect(mockList.props).toMatchObject({ items: [], isFirstLoad: true, header: null });
    expect(mockList.props?.noMatches).not.toBeNull();
    expect(() => {
      mockList.props?.onItemsEndReached();
      mockList.props?.onToggleSave('s1');
    }).not.toThrow();
    expect((mockSeen['tabs']?.['tabs'] as { count: number }[])[0]?.count).toBe(1);
  });

  it.each([['drafts', { drafts: loaded([{ id: 'd1' }]) }], ['saved', {}]])('offers no search on %s when there is nothing in it to search', (tab, setup) => {
    mockTabParam = tab;
    const { root } = mount(setup);

    expect(root.findAll((node) => node.props['placeholder'] === t().myRecipes.searchPlaceholder)).toHaveLength(0);
  });

  it('shows the drafts on the drafts tab', () => {
    mockTabParam = 'drafts';
    mount({ drafts: loaded([{ id: 'd1' }, { id: 'd2' }]) });

    expect(mockList.props?.tab).toBe('drafts');
    expect(mockList.props?.drafts).toHaveLength(2);
  });

  it('hands the shown tab’s failure to the list instead of letting it read as empty', () => {
    const failure = new NetworkFailure();
    mockTabParam = 'created';
    mount({ mine: { status: StoreStatus.Error, failure } });

    expect(mockList.props?.loadFailure).toBe(failure);
    expect(mockList.props?.isFirstLoad).toBe(false);
  });

  it('treats a tab that is still loading as a first load', () => {
    mockTabParam = 'liked';
    mount({ liked: { status: StoreStatus.Loading } });

    expect(mockList.props?.isFirstLoad).toBe(true);
    expect(mockList.props?.loadFailure).toBeNull();
  });

  it('opens a recipe, a draft and the creator, and sends "browse" to the recipes tab', () => {
    mount();

    act(() => mockList.props?.onOpenRecipe('r1'));
    act(() => mockList.props?.onOpenDraft('d1'));
    act(() => mockList.props?.onCreate());
    act(() => mockList.props?.onBrowse());

    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.recipeDetail('r1'));
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: RoutePaths.createRecipe, params: { draftId: 'd1' } });
    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.createRecipe);
    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.recipes);
  });

  it('tells the user when a confirmed draft delete fails', async () => {
    const failure = new NetworkFailure();
    mockTabParam = 'drafts';
    const { root } = mount({ drafts: loaded([{ id: 'd1' }]), deleteDraft: jest.fn(async () => fail(failure)) });

    act(() => mockList.props?.onDeleteDraft('d1'));
    await act(async () => pressByText(root, t().myRecipes.deleteRecipe));

    expect(mockToast).toHaveBeenCalledWith(failure);
  });

  it('answers a toggle-save and a drafts end-of-list without throwing, and reads drafts that have not loaded as none', () => {
    mockTabParam = 'drafts';
    mount({ drafts: { status: StoreStatus.Loading } });

    expect(mockList.props?.drafts).toHaveLength(0);
    expect(mockList.props?.isLoadingMoreDrafts).toBe(false);
    expect(mockList.props?.draftsMoreFailure).toBeNull();
    expect(() => act(() => mockList.props?.onToggleSave('r1'))).not.toThrow();
    expect(() => act(() => mockList.props?.onDraftsEndReached())).not.toThrow();
  });

  it('uses the phone header and tab bar on a phone and the web ones under the top navigation', () => {
    mount();
    expect(mockSeen['header']).toBeDefined();
    expect(mockSeen['tabs']).toBeDefined();
    expect(mockSeen['webHeader']).toBeUndefined();

    mount({ wide: true });
    expect(mockSeen['webHeader']).toBeDefined();
    expect(mockSeen['webTabs']).toBeDefined();
  });
});
