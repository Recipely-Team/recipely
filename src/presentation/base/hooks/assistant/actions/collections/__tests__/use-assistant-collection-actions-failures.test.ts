/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));
let mockUserId: string | null = 'u1';
jest.mock('@presentation/base/hooks/auth/use-signed-in-user-id', () => ({ useSignedInUserId: () => mockUserId }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { router } from 'expo-router';
import { ConflictFailure, ErrorMessageKey, NetworkFailure } from '@core/failure';
import { fail } from '@core/result/result-helpers';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { configureCollectionsStore } from '@application/collections/list/collections-store';
import { ListCollectionsUseCase } from '@application/collections/list/list-collections-use-case';
import { CreateCollectionUseCase } from '@application/collections/edit/create-collection-use-case';
import { RenameCollectionUseCase } from '@application/collections/edit/rename-collection-use-case';
import { DeleteCollectionUseCase } from '@application/collections/edit/delete-collection-use-case';
import { fakeCollectionRepository } from '@application/__fixtures__/fake-collection-repository';
import type { ApplicationStores } from '@application/di/application-stores';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { useAssistantCollectionActions } from '@presentation/base/hooks/assistant/actions/collections/use-assistant-collection-actions';

const mount = () => {
  const repo = fakeCollectionRepository([collectionOf({ id: 'c-1', name: 'Tatlılar' }), collectionOf({ id: 'c-2', name: 'Çorbalar' })]);
  const collectionsStore = configureCollectionsStore({
    list: new ListCollectionsUseCase(repo),
    create: new CreateCollectionUseCase(repo),
    rename: new RenameCollectionUseCase(repo),
    remove: new DeleteCollectionUseCase(repo),
    onChanged: jest.fn(),
  });
  const result: { current: ReturnType<typeof useAssistantCollectionActions> | null } = { current: null };
  const handle = renderAssistantHook(
    () => {
      result.current = useAssistantCollectionActions();
    },
    { collectionsStore } as unknown as Partial<ApplicationStores>,
  );
  const run = (action: string, arg?: string) => act(async () => handle.registry.run(action, arg));
  return { ...handle, run, repo, actions: () => result.current };
};

describe('useAssistantCollectionActions failure paths', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUserId = 'u1';
  });

  it('says signed_out to a guest, for opening, renaming and deleting as well as creating', async () => {
    mockUserId = null;
    const { run } = mount();

    expect(await run(AssistantAction.OpenCollection, 'Tatlılar')).toMatchObject({ ok: false, error: 'signed_out' });
    expect(await run(AssistantAction.RenameCollection, 'Tatlılar=Pastalar')).toMatchObject({ ok: false, error: 'signed_out' });
    expect(await run(AssistantAction.DeleteCollection, 'Tatlılar')).toMatchObject({ ok: false, error: 'signed_out' });
  });

  it.each([[undefined], ['   ']])('asks for a name rather than looking up %p', async (arg) => {
    const { run, repo } = mount();

    expect(await run(AssistantAction.OpenCollection, arg)).toMatchObject({ ok: false, error: 'empty' });
    expect(repo.list).not.toHaveBeenCalled();
  });

  it('says it failed, rather than that the collection is missing, when the list could not be loaded', async () => {
    const { run, repo } = mount();
    repo.list.mockResolvedValue(fail(new NetworkFailure('offline')));

    expect(await run(AssistantAction.OpenCollection, 'Tatlılar')).toMatchObject({ ok: false, error: 'failed' });
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('finds a collection by a name in other letter case, including Turkish capitals', async () => {
    const { run } = mount();

    expect(await run(AssistantAction.OpenCollection, 'ÇORBALAR')).toMatchObject({ ok: true, title: 'Çorbalar' });
  });

  it('reads the list once and reuses it for the next question', async () => {
    const { run, repo } = mount();

    await run(AssistantAction.OpenCollection, 'Tatlılar');
    await run(AssistantAction.OpenCollection, 'Çorbalar');

    expect(repo.list).toHaveBeenCalledTimes(1);
  });

  it('says the new name is taken when renaming into another collection name', async () => {
    const { run, repo } = mount();
    repo.rename.mockResolvedValue(fail(new ConflictFailure('taken', 'name', ErrorMessageKey.collectionNameTaken)));

    expect(await run(AssistantAction.RenameCollection, 'Tatlılar=Çorbalar')).toMatchObject({ ok: false, error: 'name_taken' });
  });

  it('says it failed when the rename could not be saved', async () => {
    const { run, repo } = mount();
    repo.rename.mockResolvedValue(fail(new NetworkFailure('offline')));

    expect(await run(AssistantAction.RenameCollection, 'Tatlılar=Pastalar')).toMatchObject({ ok: false, error: 'failed' });
  });

  it('says it failed when the collection could not be made for another reason than its name', async () => {
    const { run, repo } = mount();
    repo.create.mockResolvedValue(fail(new NetworkFailure('offline')));

    expect(await run(AssistantAction.CreateCollection, 'Kahvaltı')).toMatchObject({ ok: false, error: 'failed' });
  });

  describe('confirming a delete', () => {
    it('tells the user when the delete was refused, since the model already said it was waiting', async () => {
      const failure = new NetworkFailure('offline');
      const { run, repo, actions } = mount();
      repo.delete.mockResolvedValue(fail(failure));
      await run(AssistantAction.DeleteCollection, 'Tatlılar');

      await act(async () => actions()?.confirmDelete());

      expect(showErrorToast).toHaveBeenCalledWith(failure);
      expect(actions()?.pendingDelete).toBeNull();
    });

    it('does nothing when there is no pending delete', async () => {
      const { repo, actions } = mount();

      await act(async () => actions()?.confirmDelete());

      expect(repo.delete).not.toHaveBeenCalled();
    });
  });
});
