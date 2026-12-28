/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockStartTimer = jest.fn(async (..._args: unknown[]) => undefined);
jest.mock('@presentation/base/timers/timer-controls', () => ({ startTimer: (...args: unknown[]) => mockStartTimer(...args) }));

import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { stepTimerId } from '@presentation/base/timers/step-timer-id';
import type { UseCookModeResult } from '@presentation/app/recipes/[recipeId]/cook/model/use-cook-mode-result';
import { useCookModeAssistant } from '@presentation/app/recipes/[recipeId]/cook/hooks/use-cook-mode-assistant';

const STEPS = ['Fırını ısıt.', 'Soğanı 10 dakika kavur.', 'Servis et.'];

const mount = (over: Partial<UseCookModeResult> = {}) => {
  const goTo = jest.fn();
  const vm = {
    recipeId: 'soup',
    recipeName: 'Mercimek Çorbası',
    steps: STEPS,
    ingredients: ['# Çorba için', '1 su bardağı mercimek', '1 soğan'],
    navigation: { index: 1, goTo },
    completedSteps: [true, false, false],
    currentStep: STEPS[1],
    stepMinutes: 10,
    usesByStep: [[], ['1 soğan'], ['nane']],
    onToggleStep: jest.fn(),
    onNext: jest.fn(),
    note: null,
    ...over,
  } as unknown as UseCookModeResult;
  const { registry } = renderAssistantHook(() => useCookModeAssistant(vm));
  return { registry, vm, goTo };
};

describe('useCookModeAssistant', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('what the assistant sees', () => {
    it('describes where the cook is, with the step timer when the step names one', () => {
      const { registry } = mount();

      expect(registry.screenContext).toContain('cooking=Mercimek Çorbası');
      expect(registry.screenContext).toContain('step=2');
      expect(registry.screenContext).toContain('steps=3');
      expect(registry.screenContext).toContain('done=1');
      expect(registry.screenContext).toContain('stepTimerMin=10');
    });

    it('leaves the timer empty on a step that names no time', () => {
      expect(mount({ stepMinutes: null }).registry.screenContext).toContain('stepTimerMin=');
    });

    it('reads the whole recipe plus the step on screen', () => {
      const { registry } = mount();

      expect(registry.screenReading).toContain('on screen: step 2: Soğanı 10 dakika kavur.');
      expect(registry.screenReading).toContain('1 su bardağı mercimek');
      expect(registry.screenReading).toContain('Servis et.');
    });
  });

  it("reads the cook's own note", () => {
    expect(mount({ note: 'less salt' }).registry.screenReading).toContain('my note: less salt');
  });

  describe('what a step adds', () => {
    it('is told with the step, so the amount needs no second question', async () => {
      const { registry } = mount();

      expect(registry.screenReading).toContain('this step adds: 1 soğan');
      expect(await registry.run(AssistantAction.ReadStep, 'next')).toMatchObject({ summary: 'adds: nane' });
      expect(await registry.run(AssistantAction.ReadStep, 'previous')).not.toHaveProperty('summary');
    });
  });

  describe('walking the steps', () => {
    it('moves with the Next button for the next step', async () => {
      const { registry, vm, goTo } = mount();

      expect(await registry.run(AssistantAction.ReadStep)).toMatchObject({ ok: true, title: 'Servis et.', n: { step: 3, of: 3 } });
      expect(vm.onNext).toHaveBeenCalledTimes(1);
      expect(goTo).not.toHaveBeenCalled();
    });

    it('jumps to any other step', async () => {
      const { registry, vm, goTo } = mount();

      expect(await registry.run(AssistantAction.ReadStep, 'previous')).toMatchObject({ title: 'Fırını ısıt.' });
      expect(goTo).toHaveBeenCalledWith(0);
      expect(vm.onNext).not.toHaveBeenCalled();
    });

    it('says there is no such step past the last one', async () => {
      const { registry, vm } = mount({ navigation: { index: 2, goTo: jest.fn() } as never });

      expect(await registry.run(AssistantAction.ReadStep)).toMatchObject({ ok: false, error: AssistantActionError.NoSuchStep });
      expect(vm.onNext).not.toHaveBeenCalled();
    });

    it('answers nothing until the recipe has steps', async () => {
      const { registry } = mount({ steps: [] });

      expect(await registry.run(AssistantAction.ReadStep)).toMatchObject({ ok: false });
    });
  });

  describe('the step timer', () => {
    it('starts the timer the step names, with the id the button uses', async () => {
      const { registry } = mount();

      expect(await registry.run(AssistantAction.StartTimer)).toMatchObject({ ok: true, title: 'Mercimek Çorbası', n: { min: 10 } });
      expect(mockStartTimer).toHaveBeenCalledWith(stepTimerId('soup', 1, 10), 'soup', 'Mercimek Çorbası', 10);
    });

    it('says there is no cook time on a step that names none', async () => {
      const { registry } = mount({ stepMinutes: null });

      expect(await registry.run(AssistantAction.StartTimer)).toMatchObject({ ok: false, error: AssistantActionError.NoCookTime });
      expect(mockStartTimer).not.toHaveBeenCalled();
    });
  });

  describe('ingredients', () => {
    it('reads them with group headings as headings', async () => {
      const { registry } = mount();

      expect(await registry.run(AssistantAction.ReadIngredients)).toMatchObject({
        ok: true,
        summary: 'Çorba için, 1 su bardağı mercimek, 1 soğan',
        n: { ingredients: 3 },
      });
    });

    it('says there are none for a recipe that lists none', async () => {
      const { registry } = mount({ ingredients: [] });

      expect(await registry.run(AssistantAction.ReadIngredients)).toMatchObject({ ok: false, error: AssistantActionError.NoIngredients });
    });
  });

  describe('ticking steps off', () => {
    it('ticks the step on screen when none is named, counting it as done', async () => {
      const { registry, vm } = mount();

      expect(await registry.run(AssistantAction.ToggleStep)).toMatchObject({ ok: true, n: { step: 3, done: 2 } });
      expect(vm.onToggleStep).toHaveBeenCalledWith(1);
    });

    it('unticks a step that was done, and counts one fewer', async () => {
      const { registry, vm } = mount();

      expect(await registry.run(AssistantAction.ToggleStep, '1')).toMatchObject({ ok: true, n: { done: 0 } });
      expect(vm.onToggleStep).toHaveBeenCalledWith(0);
    });

    it('says not_found for a step that is not in the recipe', async () => {
      const { registry, vm } = mount();

      expect(await registry.run(AssistantAction.ToggleStep, 'banana')).toMatchObject({ ok: false, error: AssistantActionError.NotFound });
      expect(vm.onToggleStep).not.toHaveBeenCalled();
    });
  });
});
