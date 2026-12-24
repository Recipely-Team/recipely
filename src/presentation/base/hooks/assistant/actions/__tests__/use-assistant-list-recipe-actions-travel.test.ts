/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (href: string) => mockPush(href) } }));
jest.mock('@presentation/base/hooks/recipes/use-save-recipe', () => ({ useSaveRecipe: () => ({ toggleSave: jest.fn() }) }));
let mockSignedIn = true;
jest.mock('@presentation/base/hooks/auth/use-is-signed-in', () => ({ useIsSignedIn: () => mockSignedIn }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { AssistantAction, type AssistantActionType } from '@domain/assistant/actions/assistant-action-type';
import type { AssistantActionResultType } from '@domain/assistant/actions/assistant-action-result';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import type { ApplicationStores } from '@application/di/application-stores';
import { fail, ok } from '@core/result/result-helpers';
import { NetworkFailure } from '@core/failure';
import { RoutePaths } from '@presentation/base/constants';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useAssistantListRecipeActions } from '@presentation/base/hooks/assistant/actions/use-assistant-list-recipe-actions';

/** A registry where no screen ever answers in time, as when the route does not exist. */
class DeafRegistry extends AssistantActionRegistry {
  override async waitForScreenHandler(): Promise<boolean> {
    return false;
  }
}

const ROWS = [
  { id: 'r1', name: 'Baklava' },
  { id: 'r2', name: 'Mercimek Çorbası' },
];

const mount = (registry: AssistantActionRegistry, setLiked = jest.fn(async () => ok(undefined) as unknown)) => {
  const likesStore = createStore(() => ({ setLiked }));
  const savedRecipesStore = createStore(() => ({ savedIds: new Set<string>() }));
  renderHookIn(() => useAssistantListRecipeActions(ROWS), { assistantActionRegistry: registry, likesStore, savedRecipesStore } as unknown as Partial<ApplicationStores>);
  return { setLiked };
};

/** What the recipe screen does once it has mounted: register its own answer on top. */
const mountRecipeScreen = (registry: AssistantActionRegistry, action: AssistantActionType, answer: AssistantActionResultType) => {
  mockPush.mockImplementation(() => {
    registry.register(action, async () => answer);
  });
};

describe('useAssistantListRecipeActions travelling to a recipe', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSignedIn = true;
  });

  it.each([
    [AssistantAction.Unsave],
    [AssistantAction.DeleteRecipe],
  ])('opens the recipe for %s and lets its confirm sheet answer', async (action) => {
    const registry = new AssistantActionRegistry();
    mount(registry);
    mountRecipeScreen(registry, action, { ok: true, title: 'Baklava' });

    const result = await act(async () => registry.run(action, 'baklava'));

    expect(mockPush).toHaveBeenCalledWith(RoutePaths.recipeDetail('r1'));
    expect(result).toMatchObject({ ok: true, awaiting: true, title: 'Baklava' });
  });

  it('passes the recipe screen refusal through without calling it a pending question', async () => {
    const registry = new AssistantActionRegistry();
    mount(registry);
    mountRecipeScreen(registry, AssistantAction.Unsave, { ok: false, error: 'not_saved' });

    const result = await act(async () => registry.run(AssistantAction.Unsave, '2'));

    expect(mockPush).toHaveBeenCalledWith(RoutePaths.recipeDetail('r2'));
    expect(result).toMatchObject({ ok: false, error: 'not_saved' });
    expect(result).not.toHaveProperty('awaiting');
  });

  it('says the screen did not open when nothing answered in time, and can be asked again', async () => {
    const registry = new DeafRegistry();
    mount(registry);

    const first = await act(async () => registry.run(AssistantAction.Unsave, 'baklava'));
    const second = await act(async () => registry.run(AssistantAction.Unsave, 'baklava'));

    expect(first).toMatchObject({ ok: false, error: 'screen_did_not_open' });
    expect(second).toMatchObject({ ok: false, error: 'screen_did_not_open' });
    expect(mockPush).toHaveBeenCalledTimes(2);
  });

  it('does not open a second recipe while one hop is still in flight', async () => {
    const registry = new AssistantActionRegistry();
    mount(registry);
    // Nothing answers on top, so the hop re-enters this hook, which must refuse.
    const result = await act(async () => registry.run(AssistantAction.DeleteRecipe, 'baklava'));

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ ok: false, error: 'not_found' });
  });

  it('leaves a recipe it is not showing to the screen underneath', async () => {
    const registry = new AssistantActionRegistry();
    mount(registry);

    const result = await act(async () => registry.run(AssistantAction.Unsave, 'karnıyarık'));

    expect(mockPush).not.toHaveBeenCalled();
    expect(result).toMatchObject({ ok: false });
  });

  describe('liking in place', () => {
    it('refuses while signed out', async () => {
      mockSignedIn = false;
      const registry = new AssistantActionRegistry();
      const { setLiked } = mount(registry);

      const result = await act(async () => registry.run(AssistantAction.Like, 'baklava'));

      expect(result).toMatchObject({ ok: false, error: 'signed_out' });
      expect(setLiked).not.toHaveBeenCalled();
    });

    it('says the like state is not known yet when the store could not tell', async () => {
      const registry = new AssistantActionRegistry();
      mount(registry, jest.fn(async () => fail(new NetworkFailure('x')) as unknown));

      const result = await act(async () => registry.run(AssistantAction.Like, 'baklava'));

      expect(result).toMatchObject({ ok: false, error: 'not_ready' });
    });
  });
});
