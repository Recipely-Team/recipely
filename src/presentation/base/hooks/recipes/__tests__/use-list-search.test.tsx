/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router', () => ({
  useFocusEffect: (run: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(run, [run]),
}));

import { act } from 'react-test-renderer';
import { NetworkFailure, type Failure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { StoreStatus } from '@application/store/store-status';
import { recipePageOf } from '@application/__fixtures__/recipe-page-of';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';
import { RecipeListScope } from '@application/recipes/list-search/recipe-list-scope';
import { configureRecipeListSearchStore } from '@application/recipes/list-search/recipe-list-search-store';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { SEARCH_DEBOUNCE_MS } from '@presentation/base/constants/search-debounce';
import { useListSearch } from '@presentation/base/hooks/recipes/use-list-search';

const mount = (listId: string | null, found: string[] | Failure = ['a']) => {
  const fetch = jest.fn(async () => (Array.isArray(found) ? ok(recipePageOf(found.map((id) => recipeSummaryOf(id)))) : fail(found)));
  const recipeListSearchStore = configureRecipeListSearchStore({ fetch, onFound: jest.fn() });
  const assistantActionRegistry = new AssistantActionRegistry();
  const hook = renderHookIn(() => useListSearch(listId), { recipeListSearchStore, assistantActionRegistry } as unknown as Partial<ApplicationStores>);
  return { hook, fetch, recipeListSearchStore, assistantActionRegistry };
};
const rest = (): Promise<void> => act(async () => { await jest.advanceTimersByTimeAsync(SEARCH_DEBOUNCE_MS); });

describe('useListSearch', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('waits for typing to rest, then asks once', async () => {
    const { hook, fetch } = mount(RecipeListScope.Saved);
    act(() => hook.current.onChangeText('chi'));
    act(() => hook.current.onChangeText('  chicken '));
    expect(hook.current).toMatchObject({ isSearching: true, term: 'chicken', results: { status: StoreStatus.Idle } });

    await rest();

    expect(fetch.mock.calls).toEqual([[RecipeListScope.Saved, 'chicken', 1]]);
    expect(hook.current.results).toMatchObject({ status: StoreStatus.Loaded, total: 1 });
  });

  it('goes back to the list itself when cleared', async () => {
    const { hook, recipeListSearchStore } = mount(RecipeListScope.Saved);
    act(() => hook.current.onChangeText('egg'));
    await rest();

    act(() => hook.current.onClear());
    await rest();

    expect(hook.current.isSearching).toBe(false);
    expect(recipeListSearchStore.getState().listId).toBeNull();
  });

  // One store serves every list: a collection opened over My Recipes left its rows behind.
  it('does not show rows found in another list', async () => {
    const { hook, recipeListSearchStore } = mount(RecipeListScope.Saved);
    await act(async () => { await recipeListSearchStore.getState().search('c1', 'egg'); });

    expect(hook.current.results).toEqual({ status: StoreStatus.Idle });
  });

  it('searches by voice and answers how many there are', async () => {
    const { hook, assistantActionRegistry, fetch } = mount(RecipeListScope.Saved, []);
    let answer: unknown;

    await act(async () => { answer = await assistantActionRegistry.run(AssistantAction.SearchHere, 'chicken'); });

    expect(fetch).toHaveBeenCalledWith(RecipeListScope.Saved, 'chicken', 1);
    expect(hook.current.text).toBe('chicken');
    expect(answer).toMatchObject({ ok: true, n: { found: 0 } });
  });

  it('tells the model how many were found, clears on no words, and admits a failed search', async () => {
    const run = async (registry: AssistantActionRegistry, arg?: string): Promise<unknown> => {
      let answer: unknown;
      await act(async () => { answer = await registry.run(AssistantAction.SearchHere, arg); });
      return answer;
    };
    const found = mount(RecipeListScope.Saved);
    expect(await run(found.assistantActionRegistry, 'egg')).toMatchObject({ ok: true, n: { found: 1 } });
    expect(await run(found.assistantActionRegistry)).toMatchObject({ ok: true });
    expect(found.hook.current.text).toBe('');

    const failed = mount(RecipeListScope.Saved, new NetworkFailure('offline'));
    expect(await run(failed.assistantActionRegistry, 'egg')).toMatchObject({ ok: false });
  });

  it('pages, re-reads and drops rows in the search on screen', async () => {
    const { hook, fetch } = mount(RecipeListScope.Saved, ['a', 'b']);
    act(() => hook.current.onChangeText('egg'));
    await rest();

    await act(async () => { hook.current.onLoadMore(); await hook.current.refresh(); });
    act(() => hook.current.drop('a'));

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(hook.current.results).toMatchObject({ total: 1 });
  });

  it('is not offered where there is nothing to search', async () => {
    const { hook, assistantActionRegistry } = mount(null);
    act(() => hook.current.onChangeText('egg'));

    expect(hook.current.isSearching).toBe(false);
    expect(await assistantActionRegistry.run(AssistantAction.SearchHere, 'egg')).toMatchObject({ ok: false });
  });
});
