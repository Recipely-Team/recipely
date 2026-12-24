import { CancelledFailure, NetworkFailure, ValidationFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { configureSaveToStore } from '@application/collections/filing/save-to-store';
import { ListCollectionChoicesUseCase } from '@application/collections/filing/list-collection-choices-use-case';
import { SetRecipeFiledUseCase } from '@application/collections/filing/set-recipe-filed-use-case';
import { CreateCollectionUseCase } from '@application/collections/edit/create-collection-use-case';
import { fakeCollectionRepository } from '@application/__fixtures__/fake-collection-repository';

const DESSERTS = collectionOf({ id: 'c-1', name: 'Desserts' });
const SOUPS = collectionOf({ id: 'c-2', name: 'Soups' });

const setup = (collections: readonly CollectionEntity[] = [DESSERTS, SOUPS], filedIn: readonly string[] = ['c-2']) => {
  const repo = fakeCollectionRepository(collections, filedIn);
  const onFiled = jest.fn();
  const create = new CreateCollectionUseCase(repo);
  const store = configureSaveToStore({
    choices: new ListCollectionChoicesUseCase(repo),
    setFiled: new SetRecipeFiledUseCase(repo),
    create: (rawName) => create.execute(rawName),
    onFiled,
  });
  return { repo, onFiled, store };
};

/** "Save it to desserts" by voice: files the recipe in the named collection, or makes it. */
describe('save to store — filing by name', () => {
  it('files the recipe in the collection named in any case, without opening the sheet', async () => {
    const { repo, onFiled, store } = setup();
    const result = await store.getState().fileByName('r-1', ' desserts ');
    expect(result.ok && result.value).toMatchObject({ collection: { id: 'c-1' }, wasCreated: false });
    expect(repo.addRecipe).toHaveBeenCalledWith('c-1', 'r-1');
    expect(onFiled).toHaveBeenCalledWith('r-1', 'c-1', true);
    expect(store.getState().isOpen).toBe(false);
  });

  it('leaves a recipe already in that collection where it is (never toggles it out)', async () => {
    const { repo, store } = setup();
    const result = await store.getState().fileByName('r-1', 'SOUPS');
    expect(result.ok && result.value.wasCreated).toBe(false);
    expect(repo.removeRecipe).not.toHaveBeenCalled();
    expect(repo.addRecipe).not.toHaveBeenCalled();
  });

  it('makes the collection and files the recipe when no name matches', async () => {
    const { repo, store } = setup();
    const result = await store.getState().fileByName('r-1', 'Breakfast');
    expect(result.ok && result.value).toMatchObject({ collection: { id: 'c-new', name: 'Breakfast' }, wasCreated: true });
    expect(repo.addRecipe).toHaveBeenCalledWith('c-new', 'r-1');
  });

  it('refuses a blank name without asking the server', async () => {
    const { repo, store } = setup();
    const result = await store.getState().fileByName('r-1', '   ');
    expect(!result.ok && result.failure).toBeInstanceOf(ValidationFailure);
    expect(repo.listChoices).not.toHaveBeenCalled();
  });

  it('says why when the choices cannot be read, and creates nothing', async () => {
    const { repo, store } = setup();
    const offline = new NetworkFailure('offline');
    repo.listChoices.mockResolvedValueOnce(fail(offline));
    expect(await store.getState().fileByName('r-1', 'Desserts')).toEqual(fail(offline));
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('keeps the sheet open when it is already open for this recipe', async () => {
    const { store } = setup();
    await store.getState().open('r-1');
    await store.getState().fileByName('r-1', 'Desserts');
    expect(store.getState().isOpen).toBe(true);
  });

  // Review finding: after a save offered the sheet, a collection made elsewhere ("create Sweets") was
  // missing from the held choices, so "save it to Sweets" tried to create it again and the server said taken.
  it('finds a collection made after the sheet was offered, instead of creating it twice', async () => {
    const collections = [DESSERTS, SOUPS];
    const { repo, store } = setup(collections);
    await store.getState().offer('r-1');
    store.getState().close();
    collections.push(collectionOf({ id: 'c-3', name: 'Sweets' }));

    const result = await store.getState().fileByName('r-1', 'Sweets');

    expect(result.ok && result.value).toMatchObject({ collection: { id: 'c-3' }, wasCreated: false });
    expect(repo.create).not.toHaveBeenCalled();
    expect(repo.addRecipe).toHaveBeenCalledWith('c-3', 'r-1');
  });

  // Review finding: only the first page (20) was searched, so "save it to Tacos" with Tacos as the
  // 23rd collection made a second Tacos and the server answered "taken".
  describe('a name past the first page', () => {
    const many = (): CollectionEntity[] =>
      Array.from({ length: 25 }, (_, i) => collectionOf({ id: `c-${String(i + 1)}`, name: i === 22 ? 'Tacos' : `Folder ${String(i + 1)}` }));

    it('reads on to the page that has it, instead of creating it twice', async () => {
      const { repo, store } = setup(many(), []);
      const result = await store.getState().fileByName('r-1', 'tacos');
      expect(result.ok && result.value).toMatchObject({ collection: { id: 'c-23' }, wasCreated: false });
      expect(repo.listChoices).toHaveBeenCalledWith('r-1', 2, expect.any(Number));
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('creates nothing when a later page cannot be read, and says why', async () => {
      const { repo, store } = setup(many(), []);
      const offline = new NetworkFailure('offline');
      const firstPage = repo.listChoices.getMockImplementation()!;
      repo.listChoices.mockImplementationOnce(firstPage).mockResolvedValueOnce(fail(offline));
      expect(await store.getState().fileByName('r-1', 'Tacos')).toEqual(fail(offline));
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('stops reading when the server keeps promising more but sends an empty page, and creates the name', async () => {
      const { repo, store } = setup(many(), []);
      const firstPage = repo.listChoices.getMockImplementation()!;
      repo.listChoices
        .mockImplementationOnce(firstPage)
        .mockResolvedValueOnce(ok({ items: [], total: 99, page: 2, pageSize: 20, hasMore: true }));

      const result = await store.getState().fileByName('r-1', 'Nowhere');

      expect(result.ok && result.value.wasCreated).toBe(true);
      expect(repo.listChoices).toHaveBeenCalledTimes(2);
    });

    // Review finding: with the open sheet's own scroll loading page two, the search saw no new page and created.
    it('finds it while the open sheet is loading its next page', async () => {
      const { repo, store } = setup(many(), []);
      await store.getState().open('r-1');
      const scrolling = store.getState().loadMore();
      const result = await store.getState().fileByName('r-1', 'Tacos');
      await scrolling;
      expect(result.ok && result.value).toMatchObject({ collection: { id: 'c-23' }, wasCreated: false });
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('creates nothing when the sheet moves to another recipe during the search', async () => {
      const { repo, store } = setup(many(), []);
      const firstPage = repo.listChoices.getMockImplementation()!;
      repo.listChoices.mockImplementationOnce(firstPage).mockImplementationOnce(async (...args) => {
        void store.getState().open('r-2');
        return firstPage(...args);
      });
      const result = await store.getState().fileByName('r-1', 'Tacos');
      expect(!result.ok && result.failure).toBeInstanceOf(CancelledFailure);
      expect(repo.create).not.toHaveBeenCalled();
      expect(repo.addRecipe).not.toHaveBeenCalled();
    });
  });
});
