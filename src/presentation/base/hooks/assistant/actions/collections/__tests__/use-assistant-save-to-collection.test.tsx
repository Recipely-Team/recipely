import { act } from 'react-test-renderer';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { AssistantActionResultType } from '@domain/assistant/actions/assistant-action-result';
import { Email } from '@domain/common/email';
import { UserEntity } from '@domain/auth/user-entity';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import type { ApplicationStores } from '@application/di/application-stores';
import { configureSaveToStore } from '@application/collections/filing/save-to-store';
import { ListCollectionChoicesUseCase } from '@application/collections/filing/list-collection-choices-use-case';
import { SetRecipeFiledUseCase } from '@application/collections/filing/set-recipe-filed-use-case';
import { CreateCollectionUseCase } from '@application/collections/edit/create-collection-use-case';
import { fakeCollectionRepository } from '@application/__fixtures__/fake-collection-repository';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { useAssistantSaveToCollection } from '@presentation/base/hooks/assistant/actions/collections/use-assistant-save-to-collection';

const viewer = (): UserEntity => {
  const email = Email.create('cook@example.com');
  if (!email.ok) throw new Error('fixture email');
  const user = UserEntity.create({ id: 'u1', email: email.value, displayName: 'Cook' });
  if (!user.ok) throw new Error('fixture user');
  return user.value;
};

function harness(isSignedIn = true) {
  const registry = new AssistantActionRegistry();
  const repo = fakeCollectionRepository([collectionOf({ id: 'c-1', name: 'Desserts' })]);
  const create = new CreateCollectionUseCase(repo);
  const saveToStore = configureSaveToStore({
    choices: new ListCollectionChoicesUseCase(repo),
    setFiled: new SetRecipeFiledUseCase(repo),
    create: (rawName) => create.execute(rawName),
    onFiled: jest.fn(),
  });
  const Probe = (): null => {
    useAssistantSaveToCollection('r-1');
    return null;
  };
  renderComponent(<Probe />, {
    assistantActionRegistry: registry,
    authStore: authStoreOf(isSignedIn ? viewer() : null),
    saveToStore,
  } as unknown as Partial<ApplicationStores>);
  const run = async (arg?: string): Promise<AssistantActionResultType> => {
    let result: AssistantActionResultType = { ok: false };
    await act(async () => {
      result = await registry.run(AssistantAction.SaveToCollection, arg);
    });
    return result;
  };
  return { run, repo, saveToStore };
}

/** "Save this to my desserts" on a recipe, by voice. */
describe('useAssistantSaveToCollection', () => {
  it('files the open recipe in the collection the user named, in any case', async () => {
    const { run, repo, saveToStore } = harness();
    const result = await run('desserts');
    expect(result).toMatchObject({ ok: true, title: 'Desserts' });
    expect(result.summary).toBeUndefined();
    expect(repo.addRecipe).toHaveBeenCalledWith('c-1', 'r-1');
    expect(saveToStore.getState().isOpen).toBe(false);
  });

  it('makes the collection when the user has none by that name, and tells the model', async () => {
    const { run, repo } = harness();
    const result = await run('Breakfast');
    expect(result).toMatchObject({ ok: true, title: 'Breakfast' });
    expect(result.summary).toContain('Breakfast');
    expect(repo.create).toHaveBeenCalled();
    expect(repo.addRecipe).toHaveBeenCalledWith('c-new', 'r-1');
  });

  it('asks for a name rather than guessing one', async () => {
    const { run, repo } = harness();
    expect(await run('  ')).toEqual({ ok: false, error: AssistantActionError.Empty });
    expect(repo.listChoices).not.toHaveBeenCalled();
  });

  it('says signed_out to a guest', async () => {
    const { run } = harness(false);
    expect(await run('Desserts')).toEqual({ ok: false, error: AssistantActionError.SignedOut });
  });
});
