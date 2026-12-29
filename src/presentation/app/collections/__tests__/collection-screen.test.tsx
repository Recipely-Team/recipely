/**
 * CollectionScreen (/collections?id=): the gone state for a missing or unreadable collection,
 * the name, count and recipes of a loaded one, the empty state, paging, and More → Rename / Delete.
 */
import { act, type ReactTestInstance } from 'react-test-renderer';
import { create } from 'zustand';
import { ErrorMessageKey, NetworkFailure, NotFoundFailure, UnknownFailure, type Failure } from '@core/failure';
import { ok } from '@core/result/result-helpers';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';
import { SEARCH_DEBOUNCE_MS } from '@presentation/base/constants/search-debounce';
import { recipeListSearchStoreOf } from '@application/__fixtures__/recipe-list-search-store-of';
import { StoreStatus } from '@application/store/store-status';
import type { PagedList } from '@application/store/paging/paged-list';
import type { CollectionPageStore } from '@application/collections/page/collection-page-store-contract';
import type { CollectionsStore } from '@application/collections/list/collections-store-contract';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { CollectionScreen } from '@presentation/app/collections';
import { t } from '@presentation/i18n';

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) };
const mockParams: { id?: string } = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  // Runs the focus callback once on mount, as a first focus does.
  useFocusEffect: (effect: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(() => effect(), [effect]),
}));
jest.mock('@presentation/base/hooks/recipes/use-save-recipe', () => ({
  useSaveRecipe: () => ({ toggleSave: jest.fn(async () => undefined) }),
}));

const tr = t();

const loaded = (items: readonly RecipeSummaryEntity[], extra: { moreFailure?: Failure | null; hasMore?: boolean } = {}): PagedList<RecipeSummaryEntity> => ({
  status: StoreStatus.Loaded,
  items,
  page: 1,
  total: items.length,
  hasMore: extra.hasMore ?? false,
  isLoadingMore: false,
  moreFailure: extra.moreFailure ?? null,
});

interface PageSetup {
  id?: string;
  collection?: CollectionEntity | null;
  failure?: Failure | null;
  recipes?: PagedList<RecipeSummaryEntity>;
  remove?: jest.Mock;
}

const renderScreen = ({ id = 'c-1', collection = null, failure = null, recipes = { status: StoreStatus.Idle }, remove }: PageSetup = {}) => {
  if (id === '') delete mockParams.id;
  else mockParams.id = id;
  const collectionPageStore = create<CollectionPageStore>(() => ({
    collectionId: id === '' ? null : id,
    collection,
    failure,
    recipes,
    open: jest.fn(async () => undefined),
    loadMore: jest.fn(async () => undefined),
    dropRecipe: jest.fn(),
    applyChange: jest.fn(),
    clear: jest.fn(),
  }));
  const collectionsStore = create<Pick<CollectionsStore, 'remove' | 'rename'>>(() => ({
    remove: remove ?? jest.fn(async () => null),
    rename: jest.fn(async (_id: string, name: string) => ok(collectionOf({ id, name }))),
  }));
  const savedRecipesStore = create(() => ({ savedIds: new Set<string>() }));
  const { root } = renderComponent(<CollectionScreen />, {
    collectionPageStore,
    collectionsStore,
    recipeListSearchStore: recipeListSearchStoreOf(),
    savedRecipesStore,
  } as unknown as Partial<ApplicationStores>);
  return { root, collectionPageStore, collectionsStore };
};

/** The outermost pressable whose visible text includes `label`, inside `scope`. */
const pressableWithText = (scope: ReactTestInstance, label: string): ReactTestInstance => {
  const found = scope.findAll((n) => typeof n.props['onPress'] === 'function' && n.props['accessibilityRole'] === 'button' && textContent(n).includes(label));
  if (found[0] === undefined) throw new Error(`no pressable reads "${label}"`);
  return found[0];
};

const pressableLabelled = (root: ReactTestInstance, label: string): ReactTestInstance => {
  const found = root.findAll((n) => typeof n.props['onPress'] === 'function' && n.props['accessibilityLabel'] === label);
  if (found[0] === undefined) throw new Error(`no pressable labelled "${label}"`);
  return found[0];
};

/** The open sheet titled `title`. */
const sheetTitled = (root: ReactTestInstance, title: string): ReactTestInstance => {
  const found = root.findAll((n) => n.props['title'] === title && n.props['visible'] === true);
  if (found[0] === undefined) throw new Error(`no open sheet titled "${title}"`);
  return found[0];
};

const press = async (node: ReactTestInstance): Promise<void> => {
  await act(async () => {
    (node.props['onPress'] as () => void)();
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  mockRouter.canGoBack.mockReturnValue(true);
});

describe('CollectionScreen — gone', () => {
  it('shows the gone state with Back when the link has no collection id', async () => {
    const { root, collectionPageStore } = renderScreen({ id: '' });

    expect(textContent(root)).toContain(tr.collections.goneTitle);
    expect(collectionPageStore.getState().open).not.toHaveBeenCalled();
    await press(pressableWithText(root, tr.collections.back));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('Back from the gone state goes to My Recipes when there is nothing to go back to', async () => {
    mockRouter.canGoBack.mockReturnValue(false);
    const { root } = renderScreen({ id: '' });

    await press(pressableWithText(root, tr.collections.back));

    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.myRecipes);
  });

  it('shows the gone state when the collection was deleted or belongs to someone else', () => {
    const { root } = renderScreen({ failure: new NotFoundFailure('gone', ErrorMessageKey.collectionNotFound), recipes: loaded([recipeSummaryOf('r-1', 'Leftover soup')]) });

    const text = textContent(root);
    expect(text).toContain(tr.collections.goneTitle);
    expect(text).not.toContain('Leftover soup');
  });

  it('a dropped connection is not "gone": the page offers Retry instead', () => {
    const { root } = renderScreen({ failure: new NetworkFailure(), recipes: { status: 'error', failure: new NetworkFailure() } });

    const text = textContent(root);
    expect(text).not.toContain(tr.collections.goneTitle);
    expect(text).toContain(tr.errors.retry);
  });
});

describe('CollectionScreen — loaded', () => {
  it('shows the collection name, its recipe count and every recipe in it', () => {
    const { root } = renderScreen({
      collection: collectionOf({ name: 'Weeknight', recipeCount: 2 }),
      recipes: loaded([recipeSummaryOf('r-1', 'Lentil soup'), recipeSummaryOf('r-2', 'Fried rice')]),
    });

    expect(textContent(root)).toEqual(expect.arrayContaining(['Weeknight', '2 recipes', 'Lentil soup', 'Fried rice']));
    expect(textContent(root)).not.toContain(tr.collections.goneTitle);
  });

  it('re-reads the collection when the page comes into focus', () => {
    const { collectionPageStore } = renderScreen({ collection: collectionOf(), recipes: loaded([]) });

    expect(collectionPageStore.getState().open).toHaveBeenCalledWith('c-1');
  });

  it('an empty collection says so and offers Browse recipes', async () => {
    const { root } = renderScreen({ collection: collectionOf({ recipeCount: 0 }), recipes: loaded([]) });

    expect(textContent(root)).toContain(tr.collections.emptyTitle);
    await press(pressableWithText(root, tr.collections.browse));
    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.recipes);
  });

  it('asks for the next page when the grid reaches its end', () => {
    const { root, collectionPageStore } = renderScreen({
      collection: collectionOf({ recipeCount: 3 }),
      recipes: loaded([recipeSummaryOf('r-1'), recipeSummaryOf('r-2')], { hasMore: true }),
    });
    const grid = root.find((n) => typeof n.props['onEndReached'] === 'function' && n.props['numColumns'] !== undefined);
    const before = jest.mocked(collectionPageStore.getState().loadMore).mock.calls.length;

    act(() => (grid.props['onEndReached'] as () => void)());

    expect(collectionPageStore.getState().loadMore).toHaveBeenCalledTimes(before + 1);
  });

  it('a failed next page shows Try again under the recipes, which asks for it again', async () => {
    const { root, collectionPageStore } = renderScreen({
      collection: collectionOf({ recipeCount: 3 }),
      recipes: loaded([recipeSummaryOf('r-1', 'Lentil soup')], { hasMore: true, moreFailure: new UnknownFailure('offline') }),
    });
    expect(textContent(root)).toEqual(expect.arrayContaining(['Lentil soup', tr.errors.loadMoreFailed]));
    const before = jest.mocked(collectionPageStore.getState().loadMore).mock.calls.length;

    await press(pressableWithText(root, tr.errors.retry));

    expect(collectionPageStore.getState().loadMore).toHaveBeenCalledTimes(before + 1);
  });

  it('opens a recipe when its tile is tapped', async () => {
    const { root } = renderScreen({ collection: collectionOf({ recipeCount: 1 }), recipes: loaded([recipeSummaryOf('r-9', 'Lentil soup')]) });

    await press(pressableLabelled(root, 'Lentil soup'));

    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.recipeDetail('r-9'));
  });
});

describe('CollectionScreen — search', () => {
  it('says so when nothing matches, and Clear search brings the collection back', async () => {
    const { root } = renderScreen({ recipes: loaded([recipeSummaryOf('r-1', 'Leftover soup')]) });
    const field = root.find((n) => n.props['placeholder'] === t().myRecipes.searchPlaceholder && typeof n.props['onChangeText'] === 'function');
    jest.useFakeTimers();
    await act(async () => {
      (field.props['onChangeText'] as (text: string) => void)('zzz');
      await jest.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS);
    });
    await act(async () => jest.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS));
    jest.useRealTimers();
    expect(textContent(root)).toContain(t().myRecipes.searchEmptyTitle.replace('{q}', 'zzz'));

    await press(pressableWithText(root, t().myRecipes.clearSearch));

    expect(textContent(root)).not.toContain(t().myRecipes.searchEmptyBody);
  });
});

describe('CollectionScreen — More', () => {
  const loadedSetup = (remove?: jest.Mock) =>
    renderScreen({ collection: collectionOf({ name: 'Weeknight', recipeCount: 1 }), recipes: loaded([recipeSummaryOf('r-1')]), ...(remove === undefined ? {} : { remove }) });

  it('Rename opens the name sheet with the current name filled in', async () => {
    const { root } = loadedSetup();

    await press(pressableLabelled(root, tr.collections.more));
    await press(pressableWithText(sheetTitled(root, 'Weeknight'), tr.collections.rename));

    const sheet = sheetTitled(root, tr.collections.renameTitle);
    const field = sheet.find((n) => n.props['accessibilityLabel'] === tr.collections.nameLabel && n.props['value'] !== undefined);
    expect(field.props['value']).toBe('Weeknight');
  });

  it('Rename saves the new name and closes the sheet', async () => {
    const { root, collectionsStore } = loadedSetup();
    await press(pressableLabelled(root, tr.collections.more));
    await press(pressableWithText(sheetTitled(root, 'Weeknight'), tr.collections.rename));
    const sheet = sheetTitled(root, tr.collections.renameTitle);
    const field = sheet.find((n) => n.props['accessibilityLabel'] === tr.collections.nameLabel && typeof n.props['onChangeText'] === 'function');

    act(() => (field.props['onChangeText'] as (text: string) => void)('Sunday'));
    await press(pressableWithText(sheetTitled(root, tr.collections.renameTitle), tr.collections.save));

    expect(collectionsStore.getState().rename).toHaveBeenCalledWith('c-1', 'Sunday');
    expect(root.findAll((n) => n.props['title'] === tr.collections.renameTitle && n.props['visible'] === true)).toHaveLength(0);
  });

  it('Delete asks first, then removes the collection and goes back', async () => {
    const { root, collectionsStore } = loadedSetup();
    await press(pressableLabelled(root, tr.collections.more));
    await press(pressableWithText(sheetTitled(root, 'Weeknight'), tr.collections.delete));
    expect(collectionsStore.getState().remove).not.toHaveBeenCalled();

    await press(pressableWithText(sheetTitled(root, tr.collections.deleteTitle), tr.collections.delete));

    expect(collectionsStore.getState().remove).toHaveBeenCalledWith('c-1');
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('a failed delete keeps the sheet open with the error and stays on the page', async () => {
    const { root } = loadedSetup(jest.fn(async () => new UnknownFailure('offline')));
    await press(pressableLabelled(root, tr.collections.more));
    await press(pressableWithText(sheetTitled(root, 'Weeknight'), tr.collections.delete));

    await press(pressableWithText(sheetTitled(root, tr.collections.deleteTitle), tr.collections.delete));

    expect(textContent(sheetTitled(root, tr.collections.deleteTitle))).toContain(tr.collections.deleteError);
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
