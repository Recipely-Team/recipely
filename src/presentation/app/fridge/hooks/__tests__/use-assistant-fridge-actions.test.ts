import { act } from 'react-test-renderer';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { Difficulty } from '@domain/recipes/difficulty';
import type { FridgeIdea } from '@domain/fridge/ideas/fridge-idea';
import { FridgeDiet } from '@domain/fridge/ideas/fridge-diet';
import { PickSource } from '@presentation/base/utils/pick-source';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { FridgeStep } from '@presentation/app/fridge/model/flow/fridge-step';
import { useAssistantFridgeActions } from '@presentation/app/fridge/hooks/use-assistant-fridge-actions';

const idea = (title: string): FridgeIdea => ({ title, summary: '', totalMinutes: 20, difficulty: Difficulty.Easy, uses: [], missing: ['tuz'] });
const IDEAS = [idea('Menemen'), idea('Şakşuka')];

interface Setup {
  step?: string;
  chips?: string[];
  photos?: number;
  note?: string;
  maxMinutes?: number | null;
}

const mount = (setup: Setup = {}) => {
  const step = setup.step ?? FridgeStep.Ingredients;
  const flow = {
    state: {
      view: step === FridgeStep.Ideas ? { step, ideas: IDEAS } : { step },
      chips: (setup.chips ?? ['yumurta', 'domates']).map((name, key) => ({ key, name, sure: true })),
      photos: Array.from({ length: setup.photos ?? 0 }, (_, i) => ({ uri: `p${i}` })),
      note: setup.note ?? '',
      filters: { maxMinutes: setup.maxMinutes ?? null, diet: FridgeDiet.None, servings: 2 },
    },
    addPhotos: jest.fn(async () => undefined),
    findIngredients: jest.fn(async () => undefined),
    typeInstead: jest.fn(),
    addChip: jest.fn(),
    removeChip: jest.fn(),
    changeFilters: jest.fn(),
    showMore: jest.fn(),
    showIdeas: jest.fn(),
  };
  const cook = jest.fn();
  const addMissing = jest.fn(async () => true);
  const onBack = jest.fn();
  const handle = renderAssistantHook(() => useAssistantFridgeActions({ flow, cook, addMissing, onBack } as never));
  return { ...handle, flow, cook, addMissing, onBack };
};

describe('useAssistantFridgeActions', () => {
  describe('the screen line', () => {
    it('lists the step, the ingredients and the filters in force', () => {
      const { registry } = mount({ maxMinutes: 30 });

      expect(registry.screenContext).toContain('fridge step=ingredients');
      expect(registry.screenContext).toContain('ingredients=yumurta, domates');
      expect(registry.screenContext).toContain('time:30');
    });

    it('says any time when no limit is set, and carries the note once there is one', () => {
      const { registry } = mount({ note: 'az yağlı' });

      expect(registry.screenContext).toContain('time:any');
      expect(registry.screenContext).toContain('note=az yağlı');
    });

    it('numbers the ideas the user can ask to open', () => {
      const { registry } = mount({ step: FridgeStep.Ideas });

      expect(registry.screenReading).toContain('1) Menemen 2) Şakşuka');
    });
  });

  describe('the photo step', () => {
    it('opens the library by default and the camera when asked, and waits for the user', async () => {
      const { registry, flow } = mount({ step: FridgeStep.Capture });

      const first = await act(async () => registry.run(AssistantAction.AttachPhoto));
      await act(async () => registry.run(AssistantAction.AttachPhoto, ' Camera '));

      expect(first).toMatchObject({ ok: true, awaiting: true });
      expect(flow.addPhotos).toHaveBeenNthCalledWith(1, PickSource.Library);
      expect(flow.addPhotos).toHaveBeenNthCalledWith(2, PickSource.Camera);
    });

    it('will not scan before there is a photo', async () => {
      const { registry, flow } = mount({ step: FridgeStep.Capture, photos: 0 });

      const result = await act(async () => registry.run(AssistantAction.ScanFridge));

      expect(result).toMatchObject({ ok: false, error: 'not_ready' });
      expect(flow.findIngredients).not.toHaveBeenCalled();
    });

    it('scans once a photo is there', async () => {
      const { registry, flow } = mount({ step: FridgeStep.Capture, photos: 1 });

      const result = await act(async () => registry.run(AssistantAction.ScanFridge));

      expect(result).toMatchObject({ ok: true, awaiting: true });
      expect(flow.findIngredients).toHaveBeenCalled();
    });
  });

  describe('ingredients', () => {
    it('adds a typed ingredient, switching from the camera to typing first', async () => {
      const { registry, flow } = mount({ step: FridgeStep.Capture });

      const result = await act(async () => registry.run(AssistantAction.AddIngredient, ' biber '));

      expect(flow.typeInstead).toHaveBeenCalled();
      expect(flow.addChip).toHaveBeenCalledWith('biber');
      expect(result).toMatchObject({ ok: true, title: 'biber' });
    });

    it('adds to the list without leaving it when already on the ingredients step', async () => {
      const { registry, flow } = mount();

      await act(async () => registry.run(AssistantAction.AddIngredient, 'biber'));

      expect(flow.typeInstead).not.toHaveBeenCalled();
      expect(flow.addChip).toHaveBeenCalledWith('biber');
    });

    it.each([[undefined], ['   ']])('refuses an empty ingredient (%p)', async (arg) => {
      const { registry, flow } = mount();

      const result = await act(async () => registry.run(AssistantAction.AddIngredient, arg));

      expect(result).toMatchObject({ ok: false, error: 'empty' });
      expect(flow.addChip).not.toHaveBeenCalled();
    });

    it('removes the ingredient the user named', async () => {
      const { registry, flow } = mount();

      const result = await act(async () => registry.run(AssistantAction.RemoveIngredient, '2'));

      expect(flow.removeChip).toHaveBeenCalledWith(expect.objectContaining({ name: 'domates' }));
      expect(result).toMatchObject({ ok: true, title: 'domates' });
    });

    it('says an ingredient that is not on the list was not found', async () => {
      const { registry, flow } = mount();

      const result = await act(async () => registry.run(AssistantAction.RemoveIngredient, '9'));

      expect(result).toMatchObject({ ok: false, error: 'not_found' });
      expect(flow.removeChip).not.toHaveBeenCalled();
    });
  });

  describe('filters', () => {
    it('applies a spoken time limit and diet', async () => {
      const { registry, flow } = mount();

      await act(async () => registry.run(AssistantAction.AddFilter, 'time=30'));
      await act(async () => registry.run(AssistantAction.AddFilter, 'diet=high-protein'));

      expect(flow.changeFilters).toHaveBeenNthCalledWith(1, { maxMinutes: 30 });
      expect(flow.changeFilters).toHaveBeenNthCalledWith(2, { diet: FridgeDiet.HighProtein });
    });

    it('asks for key=value when the argument is not one', async () => {
      const { registry } = mount();

      expect(await registry.run(AssistantAction.AddFilter, 'vegan')).toMatchObject({ ok: false, error: 'expected_key_equals_value' });
    });

    it('refuses a filter or value the screen has none of', async () => {
      const { registry, flow } = mount();

      expect(await registry.run(AssistantAction.AddFilter, 'colour=red')).toMatchObject({ ok: false, error: 'unknown_filter' });
      expect(await registry.run(AssistantAction.AddFilter, 'time=7')).toMatchObject({ ok: false, error: 'unknown_filter' });
      expect(flow.changeFilters).not.toHaveBeenCalled();
    });

    it('clears the time and diet limits', async () => {
      const { registry, flow } = mount();

      await act(async () => registry.run(AssistantAction.ClearFilters));

      expect(flow.changeFilters).toHaveBeenCalledWith({ maxMinutes: null, diet: FridgeDiet.None });
    });
  });

  describe('ideas', () => {
    it('asks for ideas once there are ingredients', async () => {
      const { registry, flow } = mount();

      const result = await act(async () => registry.run(AssistantAction.ShowFridgeIdeas));

      expect(flow.showIdeas).toHaveBeenCalled();
      expect(result).toMatchObject({ ok: true, awaiting: true });
    });

    it('will not ask for ideas with an empty list', async () => {
      const { registry, flow } = mount({ chips: [] });

      const result = await act(async () => registry.run(AssistantAction.ShowFridgeIdeas));

      expect(result).toMatchObject({ ok: false, error: 'no_ingredients' });
      expect(flow.showIdeas).not.toHaveBeenCalled();
    });

    it('asks for more ideas when ideas are already showing', async () => {
      const { registry, flow } = mount({ step: FridgeStep.Ideas });

      await act(async () => registry.run(AssistantAction.ShowFridgeIdeas));

      expect(flow.showMore).toHaveBeenCalled();
      expect(flow.showIdeas).not.toHaveBeenCalled();
    });

    it('starts cooking the idea the user named', async () => {
      const { registry, cook } = mount({ step: FridgeStep.Ideas });

      const result = await act(async () => registry.run(AssistantAction.OpenRecipe, 'Şakşuka'));

      expect(cook).toHaveBeenCalledWith(IDEAS[1]);
      expect(result).toMatchObject({ ok: true, title: 'Şakşuka' });
    });

    it('says an idea that is not on screen was not found', async () => {
      const { registry, cook } = mount({ step: FridgeStep.Ideas });

      const result = await act(async () => registry.run(AssistantAction.OpenRecipe, 'Baklava'));

      expect(result).toMatchObject({ ok: false, error: 'not_found' });
      expect(cook).not.toHaveBeenCalled();
    });

    it('adds the missing ingredients of an idea to the shopping list', async () => {
      const { registry, addMissing } = mount({ step: FridgeStep.Ideas });

      const result = await act(async () => registry.run(AssistantAction.AddToShoppingList, '1'));

      expect(addMissing).toHaveBeenCalledWith(IDEAS[0]);
      expect(result).toMatchObject({ ok: true, title: 'Menemen' });
    });

    it('reports a shopping list that could not be written', async () => {
      const { registry, addMissing } = mount({ step: FridgeStep.Ideas });
      addMissing.mockResolvedValue(false);

      const result = await act(async () => registry.run(AssistantAction.AddToShoppingList, '1'));

      expect(result).toMatchObject({ ok: false, error: 'failed' });
    });

    it('says it found no such idea to shop for', async () => {
      const { registry, addMissing } = mount({ step: FridgeStep.Ideas });

      const result = await act(async () => registry.run(AssistantAction.AddToShoppingList, '7'));

      expect(result).toMatchObject({ ok: false, error: 'not_found' });
      expect(addMissing).not.toHaveBeenCalled();
    });
  });

  it('walks back one step on the screen own back', async () => {
    const { registry, onBack } = mount();

    await act(async () => registry.run(AssistantAction.GoBack));

    expect(onBack).toHaveBeenCalled();
  });

  it('offers the step actions only on their own step', async () => {
    const { registry } = mount({ step: FridgeStep.Ideas });

    expect(await registry.run(AssistantAction.ScanFridge)).toMatchObject({ error: 'unavailable_here' });
    expect(await registry.run(AssistantAction.ClearFilters)).toMatchObject({ error: 'unavailable_here' });
  });
});
