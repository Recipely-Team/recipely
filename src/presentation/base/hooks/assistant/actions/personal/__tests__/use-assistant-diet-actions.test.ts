import { act } from 'react-test-renderer';
import { dietProfileOf } from '@application/diet/diet-profile-of';
import { dietStore } from '@application/diet/diet-store';
import { AssistantAction, type AssistantActionType } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { AssistantActionResultType } from '@domain/assistant/actions/assistant-action-result';
import { Diet } from '@domain/diet/diet';
import { useAssistantDietActions } from '@presentation/base/hooks/assistant/actions/personal/use-assistant-diet-actions';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';

const mount = () => {
  const { registry } = renderAssistantHook(useAssistantDietActions);
  return async (action: AssistantActionType, arg?: string): Promise<AssistantActionResultType> => {
    let result: AssistantActionResultType = { ok: false };
    await act(async () => {
      result = await registry.run(action, arg);
    });
    return result;
  };
};
const profile = () => dietProfileOf(dietStore.getState().byPerson, null);

describe('diet by voice', () => {
  afterEach(() => dietStore.setState({ byPerson: {} }));

  it('sets the diet and adds and removes foods, in the words the model uses', async () => {
    const run = mount();
    expect(await run(AssistantAction.SetDiet, 'Pescatarian')).toMatchObject({ ok: true });
    expect(await run(AssistantAction.AvoidFood, 'tree nuts')).toMatchObject({ ok: true });
    expect(await run(AssistantAction.AvoidFood, 'milk')).toMatchObject({ ok: true });
    expect(await run(AssistantAction.AllowFood, 'milk')).toEqual({ ok: true, title: 'milk' });
    expect(profile().value).toEqual({ diet: Diet.Pescatarian, avoids: ['treeNuts'] });
  });

  // "You can have milk again" while the diet is vegan would be a wrong promise.
  it('says so when the diet still leaves out the food just allowed', async () => {
    const run = mount();
    await run(AssistantAction.SetDiet, 'vegan');
    expect(await run(AssistantAction.AllowFood, 'milk')).toMatchObject({ ok: true, summary: expect.stringContaining('vegan') as string });
  });

  it('refuses a diet or a food it does not know, and changes nothing', async () => {
    const run = mount();
    expect(await run(AssistantAction.SetDiet, 'keto')).toMatchObject({ ok: false, error: AssistantActionError.UnknownDiet });
    expect(await run(AssistantAction.SetDiet)).toMatchObject({ ok: false });
    expect(await run(AssistantAction.AvoidFood, 'coriander')).toMatchObject({ ok: false, error: AssistantActionError.UnknownFood });
    expect(await run(AssistantAction.AvoidFood)).toMatchObject({ ok: false });
    expect(await run(AssistantAction.AllowFood)).toMatchObject({ ok: false, error: AssistantActionError.UnknownFood });
    expect(profile().isEmpty()).toBe(true);
  });
});
