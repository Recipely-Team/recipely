import { act } from 'react-test-renderer';
import { router } from 'expo-router';
import { ConflictFailure, ErrorMessageKey } from '@core/failure';
import { fail } from '@core/result/result-helpers';
import { AssistantAction, type AssistantActionType } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { AssistantActionResultType } from '@domain/assistant/actions/assistant-action-result';
import { Email } from '@domain/common/email';
import { UserEntity } from '@domain/auth/user-entity';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import type { ApplicationStores } from '@application/di/application-stores';
import { loadedItems } from '@application/store/paging/loaded-items';
import { configureCollectionsStore } from '@application/collections/list/collections-store';
import { ListCollectionsUseCase } from '@application/collections/list/list-collections-use-case';
import { CreateCollectionUseCase } from '@application/collections/edit/create-collection-use-case';
import { RenameCollectionUseCase } from '@application/collections/edit/rename-collection-use-case';
import { DeleteCollectionUseCase } from '@application/collections/edit/delete-collection-use-case';
import { fakeCollectionRepository } from '@application/__fixtures__/fake-collection-repository';
import { RoutePaths } from '@presentation/base/constants/route-paths';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { useAssistantCollectionActions } from '@presentation/base/hooks/assistant/actions/collections/use-assistant-collection-actions';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn(), back: jest.fn(), canGoBack: () => true },
}));

const viewer = (): UserEntity => {
  const email = Email.create('cook@example.com');
  if (!email.ok) throw new Error('fixture email');
  const user = UserEntity.create({ id: 'u1', email: email.value, displayName: 'Cook' });
  if (!user.ok) throw new Error('fixture user');
  return user.value;
};

function harness(isSignedIn = true) {
  const registry = new AssistantActionRegistry();
  const repo = fakeCollectionRepository([collectionOf({ id: 'c-1', name: 'Desserts' }), collectionOf({ id: 'c-2', name: 'Soups' })]);
  const collectionsStore = configureCollectionsStore({
    list: new ListCollectionsUseCase(repo),
    create: new CreateCollectionUseCase(repo),
    rename: new RenameCollectionUseCase(repo),
    remove: new DeleteCollectionUseCase(repo),
    onChanged: jest.fn(),
  });
  const view: { pending: string | null } = { pending: null };
  const Probe = (): null => {
    view.pending = useAssistantCollectionActions().pendingDelete?.id ?? null;
    return null;
  };
  renderComponent(<Probe />, {
    assistantActionRegistry: registry,
    authStore: authStoreOf(isSignedIn ? viewer() : null),
    collectionsStore,
  } as unknown as Partial<ApplicationStores>);
  const run = async (action: AssistantActionType, arg?: string): Promise<AssistantActionResultType> => {
    let result: AssistantActionResultType = { ok: false };
    await act(async () => {
      result = await registry.run(action, arg);
    });
    return result;
  };
  const names = () => loadedItems(collectionsStore.getState().collections).map((c) => c.name);
  return { run, repo, view, names };
}

/** Collections by voice from anywhere: "make / open / rename / delete my … collection". */
describe('useAssistantCollectionActions', () => {
  beforeEach(() => jest.mocked(router.navigate).mockClear());

  describe('createCollection', () => {
    it('makes a collection with the name the user said', async () => {
      const { run, repo } = harness();
      expect(await run(AssistantAction.CreateCollection, 'Breakfast')).toEqual({ ok: true, title: 'Breakfast' });
      expect(repo.create).toHaveBeenCalled();
    });

    it('says name_taken when another collection already has that name', async () => {
      const { run, repo } = harness();
      repo.create.mockResolvedValueOnce(fail(new ConflictFailure('taken', 'name', ErrorMessageKey.collectionNameTaken)));
      expect(await run(AssistantAction.CreateCollection, 'desserts')).toEqual({ ok: false, error: AssistantActionError.NameTaken });
    });

    it('asks for a name rather than making a blank one', async () => {
      const { run, repo } = harness();
      expect(await run(AssistantAction.CreateCollection)).toEqual({ ok: false, error: AssistantActionError.Empty });
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('says signed_out to a guest', async () => {
      const { run } = harness(false);
      expect(await run(AssistantAction.CreateCollection, 'Breakfast')).toEqual({ ok: false, error: AssistantActionError.SignedOut });
    });
  });

  describe('openCollection', () => {
    it('loads the collections and opens the one named, ignoring case', async () => {
      const { run } = harness();
      expect(await run(AssistantAction.OpenCollection, 'SOUPS')).toEqual({ ok: true, title: 'Soups' });
      expect(router.navigate).toHaveBeenCalledWith(RoutePaths.collection('c-2'));
    });

    it('says not_found and goes nowhere for a name the user has no collection by', async () => {
      const { run } = harness();
      expect(await run(AssistantAction.OpenCollection, 'Breakfast')).toEqual({ ok: false, error: AssistantActionError.NotFound });
      expect(router.navigate).not.toHaveBeenCalled();
    });
  });

  describe('renameCollection', () => {
    it('renames the collection named before the = to the name after it', async () => {
      const { run, repo, names } = harness();
      expect(await run(AssistantAction.RenameCollection, 'soups=Winter soups')).toEqual({ ok: true, title: 'Winter soups' });
      expect(repo.rename).toHaveBeenCalledWith('c-2', expect.objectContaining({ value: 'Winter soups' }));
      expect(names()).toEqual(['Desserts', 'Winter soups']);
    });

    it('says not_found when no collection has the old name', async () => {
      const { run, repo } = harness();
      expect(await run(AssistantAction.RenameCollection, 'Breakfast=Brunch')).toEqual({ ok: false, error: AssistantActionError.NotFound });
      expect(repo.rename).not.toHaveBeenCalled();
    });

    it('asks for old=new when the argument is not that shape', async () => {
      const { run } = harness();
      expect(await run(AssistantAction.RenameCollection, 'Soups')).toEqual({ ok: false, error: AssistantActionError.ExpectedKeyEqualsValue });
    });
  });

  describe('deleteCollection', () => {
    it('deletes the named collection only once the user confirms', async () => {
      const { run, repo, view, names } = harness();
      expect(await run(AssistantAction.DeleteCollection, 'desserts')).toEqual({ ok: true, awaiting: true, title: 'Desserts' });
      expect(view.pending).toBe('c-1');
      expect(repo.delete).not.toHaveBeenCalled();

      await run(AssistantAction.Confirm);
      expect(repo.delete).toHaveBeenCalledWith('c-1');
      expect(view.pending).toBeNull();
      expect(names()).toEqual(['Soups']);
    });

    it('keeps the collection when the user cancels', async () => {
      const { run, repo, view } = harness();
      await run(AssistantAction.DeleteCollection, 'Desserts');
      await run(AssistantAction.Cancel);
      expect(repo.delete).not.toHaveBeenCalled();
      expect(view.pending).toBeNull();
    });

    it('says not_found and asks nothing for a name the user has no collection by', async () => {
      const { run, view } = harness();
      expect(await run(AssistantAction.DeleteCollection, 'Breakfast')).toEqual({ ok: false, error: AssistantActionError.NotFound });
      expect(view.pending).toBeNull();
    });
  });
});
