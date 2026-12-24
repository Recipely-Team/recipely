import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { useAssistantReadActions } from '@presentation/base/hooks/assistant/actions/use-assistant-read-actions';

const STEPS = ['Fırını ısıt.', 'Hamuru yoğur.', 'Pişir.'];

const mount = (ingredients: string[] = [], instructions: string[] = STEPS) =>
  renderAssistantHook(() => useAssistantReadActions(ingredients, instructions)).registry;

describe('useAssistantReadActions reading steps', () => {
  afterEach(() => jest.useRealTimers());

  it('reads on from step one, then the next, with no argument', async () => {
    const registry = mount();

    expect(await registry.run(AssistantAction.ReadStep)).toMatchObject({ ok: true, title: 'Fırını ısıt.', n: { step: 1, of: 3 } });
    expect(await registry.run(AssistantAction.ReadStep, 'next')).toMatchObject({ title: 'Hamuru yoğur.', n: { step: 2, of: 3 } });
  });

  it('goes back a step, and repeats the current one', async () => {
    const registry = mount();
    await registry.run(AssistantAction.ReadStep, '3');

    expect(await registry.run(AssistantAction.ReadStep, 'previous')).toMatchObject({ title: 'Hamuru yoğur.' });
    expect(await registry.run(AssistantAction.ReadStep, 'current')).toMatchObject({ title: 'Hamuru yoğur.' });
  });

  it('reads the first step for "current" before any step was read', async () => {
    expect(await mount().run(AssistantAction.ReadStep, 'current')).toMatchObject({ title: 'Fırını ısıt.' });
  });

  it('jumps to a numbered step', async () => {
    expect(await mount().run(AssistantAction.ReadStep, '3')).toMatchObject({ title: 'Pişir.', n: { step: 3, of: 3 } });
  });

  it.each([['0'], ['9'], ['banana']])('says there is no such step for %p, and keeps its place', async (asked) => {
    const registry = mount();
    await registry.run(AssistantAction.ReadStep, '2');

    expect(await registry.run(AssistantAction.ReadStep, asked)).toEqual({ ok: false, error: AssistantActionError.NoSuchStep });
    expect(await registry.run(AssistantAction.ReadStep, 'next')).toMatchObject({ title: 'Pişir.' });
  });

  it('says there is no step before the first', async () => {
    const registry = mount();
    await registry.run(AssistantAction.ReadStep, '1');

    expect(await registry.run(AssistantAction.ReadStep, 'previous')).toEqual({ ok: false, error: AssistantActionError.NoSuchStep });
  });

  it('says there are no ingredients once the wait for a recipe that never arrives is over', async () => {
    jest.useFakeTimers();
    const registry = mount([], []);

    const reading = registry.run(AssistantAction.ReadIngredients);
    await jest.advanceTimersByTimeAsync(3_200);

    await expect(reading).resolves.toEqual({ ok: false, error: AssistantActionError.NoIngredients });
  });

  it('reads the ingredients as one line', async () => {
    const registry = mount(['2 yumurta', '1 su bardağı un']);

    expect(await registry.run(AssistantAction.ReadIngredients)).toMatchObject({ ok: true, summary: '2 yumurta, 1 su bardağı un', n: { ingredients: 2 } });
  });
});
