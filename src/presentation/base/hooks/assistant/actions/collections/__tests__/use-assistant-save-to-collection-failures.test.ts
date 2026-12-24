/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/hooks/auth/use-signed-in-user-id', () => ({ useSignedInUserId: () => 'u1' }));

import { createStore } from 'zustand/vanilla';
import { ConflictFailure, ErrorMessageKey, NetworkFailure, type Failure } from '@core/failure';
import { fail } from '@core/result/result-helpers';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { useAssistantSaveToCollection } from '@presentation/base/hooks/assistant/actions/collections/use-assistant-save-to-collection';

const mount = (failure: Failure) => {
  const fileByName = jest.fn(async (_recipeId: string, _name: string) => fail(failure));
  const { registry } = renderAssistantHook(() => useAssistantSaveToCollection('r-1'), {
    saveToStore: createStore(() => ({ fileByName })),
  } as unknown as Partial<ApplicationStores>);
  return { registry, fileByName };
};

describe('useAssistantSaveToCollection failures', () => {
  it('asks for a name when none was said, rather than filing under nothing', async () => {
    const { registry, fileByName } = mount(new NetworkFailure('offline'));

    expect(await registry.run(AssistantAction.SaveToCollection)).toMatchObject({ ok: false, error: AssistantActionError.Empty });
    expect(fileByName).not.toHaveBeenCalled();
  });

  it('says the name is taken when another request made a collection of that name a moment ago', async () => {
    const { registry } = mount(new ConflictFailure('taken', 'name', ErrorMessageKey.collectionNameTaken));

    expect(await registry.run(AssistantAction.SaveToCollection, 'Tatlılar')).toMatchObject({ ok: false, error: AssistantActionError.NameTaken });
  });

  it('says it failed for any other refusal', async () => {
    const { registry } = mount(new NetworkFailure('offline'));

    expect(await registry.run(AssistantAction.SaveToCollection, 'Tatlılar')).toMatchObject({ ok: false, error: AssistantActionError.Failed });
  });
});
