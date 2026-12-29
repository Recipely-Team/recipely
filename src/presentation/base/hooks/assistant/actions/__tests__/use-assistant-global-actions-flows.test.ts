/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { navigate: jest.fn(), push: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({
  router: {
    navigate: (href: string) => mockRouter.navigate(href),
    push: (href: string) => mockRouter.push(href),
    back: () => mockRouter.back(),
    canGoBack: () => mockRouter.canGoBack(),
  },
}));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-press-on-screen', () => ({ useAssistantPressOnScreen: jest.fn() }));
const mockWait = jest.fn(async () => undefined);
jest.mock('@application/recipes/list/wait-for-recipe-list-query', () => ({ waitForRecipeListQuery: (...args: unknown[]) => mockWait(...(args as [])) }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants/route-paths';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { useAssistantGlobalActions } from '@presentation/base/hooks/assistant/actions/use-assistant-global-actions';

const RECIPES = [
  { id: 'r-1', name: 'Mercimek Çorbası' },
  { id: 'r-2', name: 'Baklava' },
];

const mount = (listState: unknown = { status: StoreStatus.Loaded, query: '', recipes: RECIPES }) => {
  const stopVoice = jest.fn(async () => undefined);
  const recipeListStore = createStore(() => ({ state: listState }));
  const assistantSessionStore = createStore(() => ({ stopVoice }));
  const handle = renderAssistantHook(useAssistantGlobalActions, { recipeListStore, assistantSessionStore } as unknown as Partial<ApplicationStores>);
  const run = (action: string, arg?: string) => act(async () => handle.registry.run(action, arg));
  return { ...handle, run, stopVoice, recipeListStore };
};

describe('useAssistantGlobalActions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouter.canGoBack.mockReturnValue(true);
  });

  it('reads the innermost screen aloud on readScreen', async () => {
    const { registry, run } = mount();
    registry.registerScreenReading(() => 'ekran: tarifler');

    expect(await run(AssistantAction.ReadScreen)).toMatchObject({ ok: true, summary: 'ekran: tarifler' });
  });

  describe('navigate', () => {
    it('opens a screen by any of its names', async () => {
      const { run } = mount();

      expect(await run(AssistantAction.Navigate, 'Profile')).toMatchObject({ ok: true });
      expect(mockRouter.navigate).toHaveBeenCalledWith(RoutePaths.profile);
    });

    it.each([['privacy'], ['terms']])('refuses the web page %s, since opening it ends the voice session', async (name) => {
      const { run } = mount();

      expect(await run(AssistantAction.Navigate, name)).toMatchObject({ ok: false, error: 'leaves_the_app' });
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it.each([['nowhere'], [undefined]])('says an unknown screen %p is unknown', async (name) => {
      const { run } = mount();

      expect(await run(AssistantAction.Navigate, name)).toMatchObject({ ok: false, error: 'unknown_screen' });
    });
  });

  describe('search', () => {
    it('has nothing to look up for an empty query', async () => {
      const { run } = mount();

      expect(await run(AssistantAction.Search)).toMatchObject({ ok: false, error: 'nothing_to_search' });
      expect(await run(AssistantAction.Search, '')).toMatchObject({ ok: false, error: 'nothing_to_search' });
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it('opens the feed on the query and reports how many recipes answered it', async () => {
      const { run } = mount({ status: StoreStatus.Loaded, query: 'çorba', recipes: RECIPES });

      const result = await run(AssistantAction.Search, 'çorba');

      expect(mockRouter.navigate).toHaveBeenCalledWith(RoutePaths.recipesWithSearch('çorba'));
      expect(mockWait).toHaveBeenCalled();
      expect(result).toMatchObject({ ok: true, n: { found: 2 } });
    });

    it('tells the model to offer creating the recipe when nothing matched', async () => {
      const { run } = mount({ status: StoreStatus.Loaded, query: 'ejderha', recipes: [] });

      const result = await run(AssistantAction.Search, 'ejderha');

      expect(result).toMatchObject({ ok: true, n: { found: 0 }, summary: expect.stringContaining('ejderha') });
    });

    it('gives no count when the rows on screen answer another query', async () => {
      const { run } = mount({ status: StoreStatus.Loaded, query: 'old', recipes: RECIPES });

      expect(await run(AssistantAction.Search, 'çorba')).toEqual(expect.objectContaining({ ok: true }));
      expect(await run(AssistantAction.Search, 'çorba')).not.toHaveProperty('n');
    });

    it('gives no count when the feed has not loaded', async () => {
      const { run } = mount({ status: StoreStatus.Loading });

      expect(await run(AssistantAction.Search, 'çorba')).not.toHaveProperty('n');
    });
  });

  describe('generateRecipe', () => {
    it('refuses an empty prompt', async () => {
      const { run } = mount();

      expect(await run(AssistantAction.GenerateRecipe)).toMatchObject({ ok: false, error: 'empty_prompt' });
      expect(await run(AssistantAction.GenerateRecipe, '')).toMatchObject({ ok: false, error: 'empty_prompt' });
    });

    it('opens the create screen with the prompt', async () => {
      const { run } = mount();

      await run(AssistantAction.GenerateRecipe, 'mercimek çorbası');

      expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.createRecipeWithPrompt('mercimek çorbası'));
    });
  });

  describe('openRecipe', () => {
    it.each([[undefined], ['']])('has no recipe to open for %p', async (arg) => {
      const { run } = mount();

      expect(await run(AssistantAction.OpenRecipe, arg)).toMatchObject({ ok: false, error: 'not_found' });
    });

    it('opens a recipe on screen by name', async () => {
      const { run } = mount();

      const result = await run(AssistantAction.OpenRecipe, 'baklava');

      expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.recipeDetail('r-2'));
      expect(result).toMatchObject({ ok: true, title: 'Baklava' });
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it('opens the second recipe when asked for "2"', async () => {
      const { run } = mount();

      await run(AssistantAction.OpenRecipe, '2');

      expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.recipeDetail('r-2'));
    });

    it('searches for a name that is not on screen, and opens it if the search finds it', async () => {
      const { run, recipeListStore } = mount({ status: StoreStatus.Loaded, query: '', recipes: [] });
      mockWait.mockImplementationOnce(async () => {
        recipeListStore.setState({ state: { status: StoreStatus.Loaded, query: 'karnıyarık', recipes: [{ id: 'r-9', name: 'Karnıyarık' }] } });
      });

      const result = await run(AssistantAction.OpenRecipe, 'karnıyarık');

      expect(mockRouter.navigate).toHaveBeenCalledWith(RoutePaths.recipesWithSearch('karnıyarık'));
      expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.recipeDetail('r-9'));
      expect(result).toMatchObject({ ok: true, title: 'Karnıyarık' });
    });

    it('says not found when the search finds nothing, and opens no guessed id', async () => {
      const { run } = mount({ status: StoreStatus.Loading });

      expect(await run(AssistantAction.OpenRecipe, 'karnıyarık')).toMatchObject({ ok: false, error: 'not_found' });
      expect(mockRouter.push).not.toHaveBeenCalled();
    });

    it('opens something shaped like an id directly, without a title', async () => {
      const { run } = mount({ status: StoreStatus.Loading });

      const result = await run(AssistantAction.OpenRecipe, 'abcdef123456');

      expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.recipeDetail('abcdef123456'));
      expect(result).toEqual(expect.objectContaining({ ok: true }));
      expect(result).not.toHaveProperty('title');
    });

    it('does not treat a row number past the end as a name to search for', async () => {
      const { run } = mount();

      expect(await run(AssistantAction.OpenRecipe, '7')).toMatchObject({ ok: false, error: 'not_found' });
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });
  });

  describe('goBack and stop', () => {
    it('goes back, or says there is nothing behind', async () => {
      const { run } = mount();

      expect(await run(AssistantAction.GoBack)).toMatchObject({ ok: true });
      expect(mockRouter.back).toHaveBeenCalledTimes(1);

      mockRouter.canGoBack.mockReturnValue(false);
      expect(await run(AssistantAction.GoBack)).toMatchObject({ ok: false, error: 'nothing_behind' });
      expect(mockRouter.back).toHaveBeenCalledTimes(1);
    });

    it('stops the voice session', async () => {
      const { run, stopVoice } = mount();

      expect(await run(AssistantAction.Stop)).toMatchObject({ ok: true });
      expect(stopVoice).toHaveBeenCalled();
    });
  });
});
