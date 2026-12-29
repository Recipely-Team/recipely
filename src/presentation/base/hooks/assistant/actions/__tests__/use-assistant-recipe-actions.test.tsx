import { createStore } from 'zustand/vanilla';
import { fail, ok } from '@core/result/result-helpers';
import { NetworkFailure } from '@core/failure';
import { Email } from '@domain/common/email';
import { UserEntity } from '@domain/auth/user-entity';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { useAssistantRecipeActions } from '@presentation/base/hooks/assistant/actions/use-assistant-recipe-actions';

type Deps = Parameters<typeof useAssistantRecipeActions>[0];

const email = Email.create('ada@example.com');
const user = email.ok ? UserEntity.create({ id: 'user-1', email: email.value, displayName: 'Ada' }) : null;
if (user === null || !user.ok) throw new Error('fixture user invalid');

interface Options {
  signedIn?: boolean;
  isSaved?: boolean;
  savedLoaded?: boolean;
  like?: { likedByMe: boolean } | undefined;
  addFavorite?: jest.Mock;
  removeFavorite?: jest.Mock;
  setLiked?: jest.Mock;
  deps?: Partial<Deps>;
}

const mount = (options: Options = {}) => {
  const registry = new AssistantActionRegistry();
  const addFavorite = options.addFavorite ?? jest.fn(async () => null);
  const removeFavorite = options.removeFavorite ?? jest.fn(async () => null);
  const setLiked = options.setLiked ?? jest.fn(async () => ok(undefined));
  const stores = {
    assistantActionRegistry: registry,
    authStore: authStoreOf(options.signedIn === false ? null : user.value),
    favoritesStore: createStore(() => ({ addFavorite, removeFavorite })),
    savedRecipesStore: createStore(() => ({
      savedIds: new Set(options.isSaved === true ? ['r1'] : []),
      saved: { status: options.savedLoaded === false ? StoreStatus.Loading : StoreStatus.Loaded },
    })),
    likesStore: createStore(() => ({ byRecipe: options.like === undefined ? {} : { r1: options.like }, setLiked })),
  } as unknown as Partial<ApplicationStores>;
  const deps: Deps = {
    recipeId: 'r1',
    recipeName: 'Menemen',
    ingredients: ['2 yumurta', 'domates', 'biber'],
    instructions: ['Soğanı kavur', 'Yumurtayı kır'],
    cookTimeMinutes: 20,
    facts: ['servings=2'],
    comments: ['Ayşe: harika'],
    isOwner: false,
    onPostComment: jest.fn(),
    onOpenDelete: jest.fn(),
    onRequestUnsave: jest.fn(),
    canShare: true,
    onOpenShare: jest.fn(),
    onCopyToDraft: jest.fn(),
    onStartCookTimer: jest.fn(),
    onPauseTimer: jest.fn(),
    onResumeTimer: jest.fn(),
    onStopTimer: jest.fn(),
    checkedIngredients: [true, false, false],
    completedSteps: [false, true],
    onToggleIngredient: jest.fn(),
    onToggleStep: jest.fn(),
    ...options.deps,
  };
  renderHookIn(() => useAssistantRecipeActions(deps), stores);
  return { registry, deps, addFavorite, removeFavorite, setLiked };
};

describe('useAssistantRecipeActions — the screen line', () => {
  it('names the recipe and its state so the model knows before it acts', () => {
    const { registry } = mount({ isSaved: true, like: { likedByMe: true }, deps: { isOwner: true } });
    const line = registry.screenContext;
    expect(line).toContain('recipe=Menemen');
    expect(line).toContain('saved=yes');
    expect(line).toContain('liked=yes');
    expect(line).toContain('mine=yes');
    expect(line).toContain('steps=2');
    expect(line).toContain('comments=1');
    expect(line).toContain('servings=2');
  });

  it('reads an unsaved, unliked recipe somebody else wrote as no', () => {
    const { registry } = mount({ like: { likedByMe: false } });
    const line = registry.screenContext;
    expect(line).toContain('saved=no');
    expect(line).toContain('liked=no');
    expect(line).toContain('mine=no');
  });

  it('reads the whole recipe, comments included, when asked to read the page', () => {
    const { registry } = mount();
    const reading = registry.screenReading;
    expect(reading).toContain('Menemen');
    expect(reading).toContain('Soğanı kavur');
    expect(reading).toContain('Ayşe: harika');
  });
});

describe('useAssistantRecipeActions — save and unsave', () => {
  it('saves the recipe and says which one', async () => {
    const { registry, addFavorite } = mount();
    await expect(registry.run(AssistantAction.Save)).resolves.toMatchObject({ ok: true, title: 'Menemen' });
    expect(addFavorite).toHaveBeenCalledWith('r1');
  });

  it('does not save again when it is already saved', async () => {
    const { registry, addFavorite } = mount({ isSaved: true });
    await expect(registry.run(AssistantAction.Save)).resolves.toMatchObject({ ok: true });
    expect(addFavorite).not.toHaveBeenCalled();
  });

  it('does not announce a save that failed', async () => {
    const { registry } = mount({ addFavorite: jest.fn(async () => new NetworkFailure()) });
    await expect(registry.run(AssistantAction.Save)).resolves.toMatchObject({ ok: false, error: AssistantActionError.Failed });
  });

  it('refuses to save for a signed-out visitor', async () => {
    const { registry, addFavorite } = mount({ signedIn: false });
    await expect(registry.run(AssistantAction.Save)).resolves.toMatchObject({ ok: false, error: AssistantActionError.SignedOut });
    expect(addFavorite).not.toHaveBeenCalled();
  });

  it('asks before unsaving, raising the sheet and answering awaiting', async () => {
    const { registry, deps } = mount({ isSaved: true });
    await expect(registry.run(AssistantAction.Unsave)).resolves.toMatchObject({ ok: true, awaiting: true, title: 'Menemen' });
    expect(deps.onRequestUnsave).toHaveBeenCalledTimes(1);
  });

  it('says it is not saved when asked to unsave an unsaved recipe, with no sheet', async () => {
    const { registry, deps } = mount({ isSaved: false });
    await expect(registry.run(AssistantAction.Unsave)).resolves.toMatchObject({ ok: true });
    expect(deps.onRequestUnsave).not.toHaveBeenCalled();
  });

  it('answers not ready to unsave before the saved set has loaded', async () => {
    const { registry } = mount({ savedLoaded: false, isSaved: false });
    await expect(registry.run(AssistantAction.Unsave)).resolves.toMatchObject({ ok: false, error: AssistantActionError.NotReady });
  });
});

describe('useAssistantRecipeActions — like and unlike', () => {
  it('likes through the store once it knows the recipe', async () => {
    const { registry, setLiked } = mount({ like: { likedByMe: false } });
    await expect(registry.run(AssistantAction.Like)).resolves.toMatchObject({ ok: true, title: 'Menemen' });
    expect(setLiked).toHaveBeenCalledWith('r1', true);
    await registry.run(AssistantAction.Unlike);
    expect(setLiked).toHaveBeenLastCalledWith('r1', false);
  });

  it('answers not ready when the likes store has not seen the recipe', async () => {
    const { registry, setLiked } = mount({ like: undefined });
    await expect(registry.run(AssistantAction.Like)).resolves.toMatchObject({ ok: false, error: AssistantActionError.NotReady });
    expect(setLiked).not.toHaveBeenCalled();
  });

  it('reports a failed like as failed', async () => {
    const { registry } = mount({ like: { likedByMe: false }, setLiked: jest.fn(async () => fail(new NetworkFailure())) });
    await expect(registry.run(AssistantAction.Like)).resolves.toMatchObject({ ok: false, error: AssistantActionError.Failed });
  });

  it('refuses to like for a signed-out visitor', async () => {
    const { registry } = mount({ signedIn: false, like: { likedByMe: false } });
    await expect(registry.run(AssistantAction.Like)).resolves.toMatchObject({ ok: false, error: AssistantActionError.SignedOut });
  });
});

describe('useAssistantRecipeActions — timers', () => {
  it('starts the cook timer with the recipe\'s minutes', async () => {
    const { registry, deps } = mount();
    await expect(registry.run(AssistantAction.StartTimer)).resolves.toMatchObject({ ok: true, n: { min: 20 } });
    expect(deps.onStartCookTimer).toHaveBeenCalledTimes(1);
  });

  it('refuses to start a timer for a recipe with no cook time', async () => {
    const { registry, deps } = mount({ deps: { cookTimeMinutes: 0 } });
    await expect(registry.run(AssistantAction.StartTimer)).resolves.toMatchObject({ ok: false, error: AssistantActionError.NoCookTime });
    expect(deps.onStartCookTimer).not.toHaveBeenCalled();
  });

  it('pauses, resumes and stops the screen timer', async () => {
    const { registry, deps } = mount();
    await registry.run(AssistantAction.PauseTimer);
    await registry.run(AssistantAction.ResumeTimer);
    await registry.run(AssistantAction.StopTimer);
    expect(deps.onPauseTimer).toHaveBeenCalledTimes(1);
    expect(deps.onResumeTimer).toHaveBeenCalledTimes(1);
    expect(deps.onStopTimer).toHaveBeenCalledTimes(1);
  });
});

describe('useAssistantRecipeActions — comments and ticking', () => {
  it('posts the text it was given', async () => {
    const { registry, deps } = mount();
    await expect(registry.run(AssistantAction.AddComment, 'Çok güzel')).resolves.toMatchObject({ ok: true });
    expect(deps.onPostComment).toHaveBeenCalledWith('Çok güzel');
  });

  it.each([[undefined], ['']])('refuses an empty comment (%p)', async (text) => {
    const { registry, deps } = mount();
    await expect(registry.run(AssistantAction.AddComment, text)).resolves.toMatchObject({ ok: false, error: AssistantActionError.Empty });
    expect(deps.onPostComment).not.toHaveBeenCalled();
  });

  it('ticks an ingredient by name and counts one more checked', async () => {
    const { registry, deps } = mount();
    await expect(registry.run(AssistantAction.ToggleIngredient, 'domates')).resolves.toMatchObject({ ok: true, n: { ing: 3, checked: 2 } });
    expect(deps.onToggleIngredient).toHaveBeenCalledWith(1);
  });

  it('unticks a checked ingredient by position and counts one fewer', async () => {
    const { registry, deps } = mount();
    await expect(registry.run(AssistantAction.ToggleIngredient, '1')).resolves.toMatchObject({ ok: true, n: { checked: 0 } });
    expect(deps.onToggleIngredient).toHaveBeenCalledWith(0);
  });

  it('answers not found for an ingredient that is not in the list', async () => {
    const { registry, deps } = mount();
    await expect(registry.run(AssistantAction.ToggleIngredient, 'safran')).resolves.toMatchObject({ ok: false, error: AssistantActionError.NotFound });
    expect(deps.onToggleIngredient).not.toHaveBeenCalled();
  });

  it('ticks a step and counts, unticks a done one, and rejects a missing one', async () => {
    const { registry, deps } = mount();
    await expect(registry.run(AssistantAction.ToggleStep, '1')).resolves.toMatchObject({ ok: true, n: { step: 2, done: 2 } });
    await expect(registry.run(AssistantAction.ToggleStep, '2')).resolves.toMatchObject({ ok: true, n: { done: 0 } });
    expect(deps.onToggleStep).toHaveBeenCalledWith(0);
    await expect(registry.run(AssistantAction.ToggleStep, '9')).resolves.toMatchObject({ ok: false, error: AssistantActionError.NotFound });
  });
});

describe('useAssistantRecipeActions — copy, share and delete', () => {
  it('copies to a draft and answers awaiting', async () => {
    const { registry, deps } = mount();
    await expect(registry.run(AssistantAction.DuplicateRecipe)).resolves.toMatchObject({ ok: true, awaiting: true });
    expect(deps.onCopyToDraft).toHaveBeenCalledTimes(1);
  });

  it('opens the share sheet for a published recipe and refuses for an unpublished one', async () => {
    const shareable = mount();
    await expect(shareable.registry.run(AssistantAction.ShareRecipe)).resolves.toMatchObject({ ok: true, awaiting: true });
    expect(shareable.deps.onOpenShare).toHaveBeenCalledTimes(1);
    const hidden = mount({ deps: { canShare: false } });
    await expect(hidden.registry.run(AssistantAction.ShareRecipe)).resolves.toMatchObject({ ok: false, error: AssistantActionError.NotPublished });
    expect(hidden.deps.onOpenShare).not.toHaveBeenCalled();
  });

  it('opens the delete confirmation for the owner only, never deleting on its own', async () => {
    const owner = mount({ deps: { isOwner: true } });
    await expect(owner.registry.run(AssistantAction.DeleteRecipe)).resolves.toMatchObject({ ok: true, awaiting: true });
    expect(owner.deps.onOpenDelete).toHaveBeenCalledTimes(1);
    const stranger = mount();
    await expect(stranger.registry.run(AssistantAction.DeleteRecipe)).resolves.toMatchObject({ ok: false, error: AssistantActionError.NotYours });
    expect(stranger.deps.onOpenDelete).not.toHaveBeenCalled();
  });
});
