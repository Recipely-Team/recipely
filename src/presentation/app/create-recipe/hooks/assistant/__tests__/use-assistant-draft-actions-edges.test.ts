import { act } from 'react-test-renderer';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { Difficulty } from '@domain/recipes/difficulty';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import type { ApplicationStores } from '@application/di/application-stores';
import { mockStoreReading } from '@presentation/base/test-support/mock-store-reading';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useAssistantDraftActions } from '@presentation/app/create-recipe/hooks/assistant/use-assistant-draft-actions';

const recipe = (overrides: Partial<EditableRecipe> = {}): EditableRecipe => ({
  name: 'Taslak',
  cuisine: null,
  category: '',
  difficulty: Difficulty.Easy,
  prepTimeMinutes: 0,
  cookTimeMinutes: 0,
  servings: 2,
  ingredients: ['2 yumurta', '1 su bardağı süt'],
  instructions: ['Fırını ısıt', 'Pişir'],
  media: [],
  tips: [], stepMap: null, reading: null,
  ...overrides,
});

function mount(options: { isDraftVisible?: boolean; saveProblem?: string | null; recipe?: EditableRecipe } = {}) {
  const registry = new AssistantActionRegistry();
  const taxonomyStore = mockStoreReading(() => ({ cuisines: [], categories: [] })) as unknown as ApplicationStores['taxonomyStore'];
  const spies = {
    onUpdateField: jest.fn(),
    onAppendIngredient: jest.fn(),
    onRemoveIngredient: jest.fn(),
    onAppendStep: jest.fn(),
    onRemoveStep: jest.fn(),
    onOpenPhotos: jest.fn(),
    onSubmitRefine: jest.fn(),
    onRegenerate: jest.fn(),
    onRequestPublish: jest.fn(),
    onSaveNow: jest.fn(async () => true),
    onResumeDraft: jest.fn(),
    onGenerateAnother: jest.fn(() => false),
  };
  const isDraftVisible = options.isDraftVisible ?? true;
  renderHookIn(
    () =>
      useAssistantDraftActions({
        isDraftVisible,
        isPromptVisible: !isDraftVisible,
        isExitPending: false,
        saveProblem: options.saveProblem ?? null,
        resumableDraft: null,
        recipe: options.recipe ?? recipe(),
        ...spies,
      }),
    { assistantActionRegistry: registry, taxonomyStore } as unknown as Partial<ApplicationStores>,
  );
  return { registry, spies };
}

describe('useAssistantDraftActions edge cases', () => {
  it.each([
    [AssistantAction.AddIngredient, 'empty'],
    [AssistantAction.AddStep, 'empty'],
    [AssistantAction.RefineDraft, 'empty'],
    [AssistantAction.GenerateRecipe, 'empty_prompt'],
  ])('%s with no words answers %s instead of writing a blank row', async (action, error) => {
    const { registry, spies } = mount();

    const missing = await act(async () => registry.run(action));
    const blank = await act(async () => registry.run(action, ''));

    expect(missing).toMatchObject({ ok: false, error });
    expect(blank).toMatchObject({ ok: false, error });
    expect(spies.onAppendIngredient).not.toHaveBeenCalled();
    expect(spies.onAppendStep).not.toHaveBeenCalled();
    expect(spies.onSubmitRefine).not.toHaveBeenCalled();
    expect(spies.onGenerateAnother).not.toHaveBeenCalled();
  });

  it('refuses to remove an ingredient that is not in the list', async () => {
    const { registry, spies } = mount();

    const result = await act(async () => registry.run(AssistantAction.RemoveIngredient, '99'));

    expect(result).toMatchObject({ ok: false, error: 'not_found' });
    expect(spies.onRemoveIngredient).not.toHaveBeenCalled();
  });

  it('refuses to remove a step that is not in the list', async () => {
    const { registry, spies } = mount();

    const result = await act(async () => registry.run(AssistantAction.RemoveStep, '99'));

    expect(result).toMatchObject({ ok: false, error: 'not_found' });
    expect(spies.onRemoveStep).not.toHaveBeenCalled();
  });

  it('removes the ingredient the user named and reports one fewer', async () => {
    const { registry, spies } = mount();

    const result = await act(async () => registry.run(AssistantAction.RemoveIngredient, '1'));

    expect(spies.onRemoveIngredient).toHaveBeenCalledWith(0);
    expect(result).toMatchObject({ ok: true, n: { ing: 1, step: 2 } });
  });

  it('removes the step the user named and reports one fewer', async () => {
    const { registry, spies } = mount();

    const result = await act(async () => registry.run(AssistantAction.RemoveStep, '2'));

    expect(spies.onRemoveStep).toHaveBeenCalledWith(1);
    expect(result).toMatchObject({ ok: true, n: { ing: 2, step: 1 } });
  });

  it('tells the model why a publish was refused, so "why was it not saved" has an answer', () => {
    const { registry } = mount({ saveProblem: 'title_too_short' });

    expect(registry.screenContext).toContain('problem=title_too_short');
  });

  it('names an unnamed draft on the screen line', () => {
    const { registry } = mount({ recipe: recipe({ name: '' }) });

    expect(registry.screenContext).toContain('draft=untitled');
  });

  it('describes only the resume state while the prompt phase is showing', () => {
    const { registry } = mount({ isDraftVisible: false });

    expect(registry.screenContext).toContain('draft=none');
    expect(registry.screenReading).toBe('draft=none');
  });
});
