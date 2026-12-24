import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import { OsIntentId } from '@domain/assistant/os/os-intent-id';
import { runOsRequest } from '@presentation/base/hooks/assistant/os/run-os-request';

const RECIPE_ID = '5621c6c4-1cc9-4442-bb75-e88db208e42a';

describe('runOsRequest — "save a recipe" from Siri opened the app and saved nothing', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  /** The feed, which knows recipes by name and so declines an id. */
  const withFeed = (): AssistantActionRegistry => {
    const registry = new AssistantActionRegistry();
    registry.register(AssistantAction.Save, async () => ({ ok: false, notMine: true }));
    return registry;
  };

  it('opens the recipe and lets its own screen save it', async () => {
    const registry = withFeed();
    const saved = jest.fn(async () => ({ ok: true as const }));
    registry.register(AssistantAction.OpenRecipe, async (arg) => {
      expect(arg).toBe(RECIPE_ID);
      setTimeout(() => {
        registry.register(AssistantAction.Save, saved);
        registry.register(AssistantAction.ReadIngredients, async () => ({ ok: true }));
      }, 3_000);
      return { ok: true };
    });

    const running = runOsRequest(registry, { id: OsIntentId.SaveRecipe, action: AssistantAction.Save, arg: RECIPE_ID });
    await jest.advanceTimersByTimeAsync(3_000);

    expect((await running).ok).toBe(true);
    expect(saved).toHaveBeenCalledWith(undefined);
  });

  it('answers the reason the recipe could not be opened instead of waiting for a screen that will never come', async () => {
    const registry = withFeed();
    registry.register(AssistantAction.OpenRecipe, async () => ({ ok: false, error: AssistantActionError.NotFound }));

    const result = await runOsRequest(registry, { id: OsIntentId.SaveRecipe, action: AssistantAction.Save, arg: RECIPE_ID });

    expect(result).toMatchObject({ ok: false, error: AssistantActionError.NotFound });
  });

  it('is not satisfied by another recipe already on screen', async () => {
    const registry = withFeed();
    const wrongRecipe = jest.fn(async () => ({ ok: true as const }));
    registry.register(AssistantAction.Save, wrongRecipe);
    registry.register(AssistantAction.ReadIngredients, async () => ({ ok: true }));
    registry.register(AssistantAction.OpenRecipe, async () => ({ ok: true }));

    const running = runOsRequest(registry, { id: OsIntentId.SaveRecipe, action: AssistantAction.Save, arg: RECIPE_ID });
    await jest.advanceTimersByTimeAsync(20_000);

    expect((await running).error).toBe(AssistantActionError.ScreenDidNotOpen);
    expect(wrongRecipe).not.toHaveBeenCalled();
  });

  it('waits out a screen that is still loading', async () => {
    const registry = new AssistantActionRegistry();
    let calls = 0;
    registry.register(AssistantAction.AddWater, async () => {
      calls += 1;
      return calls < 3 ? { ok: false, error: AssistantActionError.NotReady } : { ok: true };
    });

    const running = runOsRequest(registry, { id: OsIntentId.AddWater, action: AssistantAction.AddWater, arg: '2' });
    await jest.advanceTimersByTimeAsync(5_000);

    expect((await running).ok).toBe(true);
    expect(calls).toBe(3);
  });

  it('does not repeat an action that failed for good', async () => {
    const registry = new AssistantActionRegistry();
    const refuse = jest.fn(async () => ({ ok: false as const, error: AssistantActionError.SignedOut }));
    registry.register(AssistantAction.LogMeal, refuse);

    await runOsRequest(registry, { id: OsIntentId.LogMeal, action: AssistantAction.LogMeal, arg: 'menemen' });

    expect(refuse).toHaveBeenCalledTimes(1);
  });
});
