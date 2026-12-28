/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) };
let mockParams: { id?: string } = { id: 'c1' };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (run: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(run, [run]),
}));
const mockToggleSave = jest.fn(async (_id: string) => undefined);
jest.mock('@presentation/base/hooks/recipes/use-save-recipe', () => ({ useSaveRecipe: () => ({ toggleSave: (id: string) => mockToggleSave(id) }) }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { recipeListSearchStoreOf } from '@application/__fixtures__/recipe-list-search-store-of';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { CollectionSheet } from '@presentation/app/collections/model/collection-sheet';
import { useCollectionPage } from '@presentation/app/collections/hooks/use-collection-page';

const offline = new NetworkFailure('offline');

const mount = (page: { collectionId?: string | null; recipes?: unknown; failure?: unknown } = {}, saved: string[] = ['r1']) => {
  const pageActions = { open: jest.fn(async () => undefined), loadMore: jest.fn(async () => undefined), dropRecipe: jest.fn() };
  const collectionPageStore = createStore(() => ({
    collectionId: page.collectionId === undefined ? 'c1' : page.collectionId,
    collection: { id: 'c1', name: 'Kahvaltılıklar' },
    failure: page.failure ?? null,
    recipes: page.recipes ?? { status: StoreStatus.Loaded, items: [{ id: 'r1' }], total: 1 },
    ...pageActions,
  }));
  const collectionActions = { rename: jest.fn(async () => ok(undefined) as unknown), remove: jest.fn(async () => null as unknown) };
  const collectionsStore = createStore(() => collectionActions);
  const savedRecipesStore = createStore(() => ({ savedIds: new Set(saved) }));
  const hook = renderHookIn(useCollectionPage, { collectionPageStore, collectionsStore, savedRecipesStore, recipeListSearchStore: recipeListSearchStoreOf(), assistantActionRegistry: new AssistantActionRegistry() } as unknown as Partial<ApplicationStores>);
  return { hook, pageActions, collectionActions, savedRecipesStore };
};

describe('useCollectionPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { id: 'c1' };
    mockRouter.canGoBack.mockReturnValue(true);
  });

  describe('opening', () => {
    it('opens the collection named in the link when the page is focused', () => {
      const { hook, pageActions } = mount();

      expect(pageActions.open).toHaveBeenCalledWith('c1');
      expect(hook.current.collection).toMatchObject({ name: 'Kahvaltılıklar' });
      expect(hook.current.recipes).toEqual([{ id: 'r1' }]);
    });

    it.each([[{}], [{ id: '' }]])('asks for nothing when the link names no collection (%p)', (params) => {
      mockParams = params;

      const { hook, pageActions } = mount();
      act(() => hook.current.refresh());

      expect(hook.current.collectionId).toBeNull();
      expect(pageActions.open).not.toHaveBeenCalled();
    });

    it('shows nothing of a collection the store holds for another id', () => {
      const { hook } = mount({ collectionId: 'other', failure: offline });

      expect(hook.current.collection).toBeNull();
      expect(hook.current.failure).toBeNull();
    });

    it('carries the failure of this collection', () => {
      expect(mount({ failure: offline }).hook.current.failure).toBe(offline);
    });

    it('reloads on refresh and loads the next page on request', () => {
      const { hook, pageActions } = mount();
      pageActions.open.mockClear();

      hook.current.refresh();
      hook.current.loadMore();

      expect(pageActions.open).toHaveBeenCalledWith('c1');
      expect(pageActions.loadMore).toHaveBeenCalled();
    });

    it.each([
      [StoreStatus.Idle, true],
      [StoreStatus.Loading, true],
      [StoreStatus.Loaded, false],
      [StoreStatus.Error, false],
    ])('while the recipes are %s, isLoadingFirst is %s', (status, expected) => {
      const { hook } = mount({ recipes: { status, items: [], total: 0 } });

      expect(hook.current.isLoadingFirst).toBe(expected);
    });
  });

  describe('navigation', () => {
    it('goes back when it can, and to My Recipes when the page was opened cold', () => {
      const { hook } = mount();

      hook.current.back();
      expect(mockRouter.back).toHaveBeenCalled();

      mockRouter.canGoBack.mockReturnValue(false);
      hook.current.back();
      expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.myRecipes);
    });

    it('browses the feed and opens a recipe', () => {
      const { hook } = mount();

      hook.current.browse();
      hook.current.openRecipe('r7');

      expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.recipes);
      expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.recipeDetail('r7'));
    });
  });

  describe('searching the collection', () => {
    it('shows the matches instead of the collection, and pages and re-reads them', async () => {
      const { hook, pageActions } = mount();
      expect(hook.current.isSearchOffered).toBe(true);
      pageActions.open.mockClear();

      act(() => hook.current.search.onChangeText('egg'));
      act(() => {
        hook.current.loadMore();
        hook.current.refresh();
      });

      expect(hook.current.recipes).toEqual([]);
      expect(hook.current.isLoadingFirst).toBe(true);
      expect(pageActions.loadMore).not.toHaveBeenCalled();
    });

    it('offers no search in an empty collection', () => {
      expect(mount({ recipes: { status: StoreStatus.Loaded, items: [], total: 0 } }).hook.current.isSearchOffered).toBe(false);
    });
  });

  describe('un-saving from the page', () => {
    it('drops the recipe from the collection once it is no longer saved', async () => {
      const { hook, pageActions, savedRecipesStore } = mount({}, ['r1']);
      mockToggleSave.mockImplementationOnce(async () => {
        savedRecipesStore.setState({ savedIds: new Set<string>() });
      });

      await act(async () => hook.current.toggleSave('r1'));

      expect(pageActions.dropRecipe).toHaveBeenCalledWith('r1');
    });

    it('keeps the recipe when it is still saved afterwards', async () => {
      const { hook, pageActions } = mount({}, ['r1']);

      await act(async () => hook.current.toggleSave('r1'));

      expect(pageActions.dropRecipe).not.toHaveBeenCalled();
    });
  });

  describe('sheets', () => {
    it('opens the menu, then rename or delete, and closes them', () => {
      const { hook } = mount();

      act(() => hook.current.openMenu());
      expect(hook.current.sheet).toBe(CollectionSheet.Menu);
      act(() => hook.current.askRename());
      expect(hook.current.sheet).toBe(CollectionSheet.Rename);
      act(() => hook.current.askDelete());
      expect(hook.current.sheet).toBe(CollectionSheet.Delete);
      act(() => hook.current.closeSheet());
      expect(hook.current.sheet).toBe(CollectionSheet.None);
    });

    it('renames and closes the sheet', async () => {
      const { hook, collectionActions } = mount();
      act(() => hook.current.askRename());

      const failure = await act(async () => hook.current.rename('Akşam yemekleri'));

      expect(collectionActions.rename).toHaveBeenCalledWith('c1', 'Akşam yemekleri');
      expect(failure).toBeNull();
      expect(hook.current.sheet).toBe(CollectionSheet.None);
    });

    it('hands the rename failure back and leaves the sheet open for another try', async () => {
      const { hook, collectionActions } = mount();
      collectionActions.rename.mockResolvedValue(fail(offline));
      act(() => hook.current.askRename());

      const failure = await act(async () => hook.current.rename('Akşam yemekleri'));

      expect(failure).toBe(offline);
      expect(hook.current.sheet).toBe(CollectionSheet.Rename);
    });

    it('renames nothing without a collection', async () => {
      mockParams = {};
      const { hook, collectionActions } = mount();

      expect(await act(async () => hook.current.rename('x'))).toBeNull();
      expect(collectionActions.rename).not.toHaveBeenCalled();
    });
  });

  describe('deleting', () => {
    it('removes the collection, closes the sheet and leaves the page', async () => {
      const { hook, collectionActions } = mount();
      act(() => hook.current.askDelete());

      await act(async () => hook.current.confirmDelete('Silinemedi'));

      expect(collectionActions.remove).toHaveBeenCalledWith('c1');
      expect(hook.current.sheet).toBe(CollectionSheet.None);
      expect(hook.current.isDeleting).toBe(false);
      expect(mockRouter.back).toHaveBeenCalled();
    });

    it('keeps the sheet and shows the given copy when the delete failed, until the sheet is closed', async () => {
      const { hook, collectionActions } = mount();
      collectionActions.remove.mockResolvedValue(offline);
      act(() => hook.current.askDelete());

      await act(async () => hook.current.confirmDelete('Silinemedi'));

      expect(hook.current.deleteError).toBe('Silinemedi');
      expect(hook.current.sheet).toBe(CollectionSheet.Delete);
      expect(mockRouter.back).not.toHaveBeenCalled();

      act(() => hook.current.closeSheet());
      expect(hook.current.deleteError).toBeUndefined();
    });

    it('deletes nothing without a collection', async () => {
      mockParams = {};
      const { hook, collectionActions } = mount();

      await act(async () => hook.current.confirmDelete('Silinemedi'));

      expect(collectionActions.remove).not.toHaveBeenCalled();
      expect(hook.current.isDeleting).toBe(false);
    });
  });
});
