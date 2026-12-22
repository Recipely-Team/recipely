import { ConflictFailure, ErrorMessageKey, NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import { CollectionName } from '@domain/collections/collection-name';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { loadedItems } from '@application/store/paging/loaded-items';
import { StoreStatus } from '@application/store/store-status';
import { configureSaveToStore } from '@application/collections/filing/save-to-store';
import { ListCollectionChoicesUseCase } from '@application/collections/filing/list-collection-choices-use-case';
import { SetRecipeFiledUseCase } from '@application/collections/filing/set-recipe-filed-use-case';
import { CreateCollectionUseCase } from '@application/collections/edit/create-collection-use-case';
import { fakeCollectionRepository } from '@application/__fixtures__/fake-collection-repository';

const setup = (collections: readonly CollectionEntity[] = [collectionOf({ id: 'c-1', recipeCount: 2 }), collectionOf({ id: 'c-2', recipeCount: 5 })], filedIn: readonly string[] = ['c-2']) => {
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

const rows = (store: ReturnType<typeof setup>['store']) =>
  loadedItems(store.getState().choices).map((choice) => [choice.collection.id, choice.holdsRecipe, choice.collection.recipeCount]);

describe('save to store', () => {
  it('opens for a recipe and loads its choices asking about that recipe', async () => {
    const { repo, store } = setup();
    await store.getState().open('r-1');
    expect(repo.listChoices).toHaveBeenCalledWith('r-1', 1, expect.any(Number));
    expect(store.getState()).toMatchObject({ recipeId: 'r-1', isOpen: true });
    expect(rows(store)).toEqual([['c-1', false, 2], ['c-2', true, 5]]);
  });

  it('offer resolves false and stays closed when the viewer has no collection', async () => {
    const { store } = setup([], []);
    expect(await store.getState().offer('r-1')).toBe(false);
    expect(store.getState().isOpen).toBe(false);
  });

  it('offer resolves true and opens when the viewer has a collection', async () => {
    const { store } = setup();
    expect(await store.getState().offer('r-1')).toBe(true);
    expect(store.getState().isOpen).toBe(true);
  });

  it('ticking an unticked row files the recipe, then flips the row and counts it', async () => {
    const { repo, store, onFiled } = setup();
    await store.getState().open('r-1');
    expect(await store.getState().toggle('c-1')).toBeNull();
    expect(repo.addRecipe).toHaveBeenCalledWith('c-1', 'r-1');
    expect(repo.removeRecipe).not.toHaveBeenCalled();
    expect(rows(store)).toEqual([['c-1', true, 3], ['c-2', true, 5]]);
    expect(onFiled).toHaveBeenCalledWith('r-1', 'c-1', true);
  });

  it('unticking a ticked row takes the recipe out and counts it down', async () => {
    const { repo, store, onFiled } = setup();
    await store.getState().open('r-1');
    expect(await store.getState().toggle('c-2')).toBeNull();
    expect(repo.removeRecipe).toHaveBeenCalledWith('c-2', 'r-1');
    expect(rows(store)).toEqual([['c-1', false, 2], ['c-2', false, 4]]);
    expect(onFiled).toHaveBeenCalledWith('r-1', 'c-2', false);
  });

  it('the row does not flip until the server answers', async () => {
    const { repo, store } = setup();
    await store.getState().open('r-1');
    let answer: (value: ReturnType<typeof ok<void>>) => void = () => undefined;
    repo.addRecipe.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    const ticking = store.getState().toggle('c-1');
    expect(rows(store)[0]).toEqual(['c-1', false, 2]);
    expect(store.getState().pending.has('c-1')).toBe(true);
    answer(ok(undefined));
    await ticking;
    expect(rows(store)[0]).toEqual(['c-1', true, 3]);
    expect(store.getState().pending.has('c-1')).toBe(false);
  });

  it('a refused tick says why and never shows as done', async () => {
    const { repo, store, onFiled } = setup();
    await store.getState().open('r-1');
    const offline = new NetworkFailure('offline');
    repo.addRecipe.mockResolvedValueOnce(fail(offline));
    expect(await store.getState().toggle('c-1')).toBe(offline);
    expect(rows(store)[0]).toEqual(['c-1', false, 2]);
    expect(store.getState().pending.size).toBe(0);
    expect(onFiled).not.toHaveBeenCalled();
  });

  it('a second tap on a row whose tick is on its way is ignored', async () => {
    const { repo, store } = setup();
    await store.getState().open('r-1');
    let answer: (value: ReturnType<typeof ok<void>>) => void = () => undefined;
    repo.addRecipe.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    const first = store.getState().toggle('c-1');
    expect(await store.getState().toggle('c-1')).toBeNull();
    answer(ok(undefined));
    await first;
    expect(repo.addRecipe).toHaveBeenCalledTimes(1);
    expect(repo.removeRecipe).not.toHaveBeenCalled();
    expect(rows(store)[0]).toEqual(['c-1', true, 3]);
  });

  it('createAndFile makes a collection, files the recipe in it and shows it first, ticked, holding one', async () => {
    const { repo, store, onFiled } = setup();
    await store.getState().open('r-1');
    const result = await store.getState().createAndFile(' Soups ');
    expect(repo.create).toHaveBeenCalledWith(expect.any(CollectionName));
    expect(repo.addRecipe).toHaveBeenCalledWith('c-new', 'r-1');
    expect(result.ok && result.value.id).toBe('c-new');
    expect(rows(store)).toEqual([['c-new', true, 1], ['c-1', false, 2], ['c-2', true, 5]]);
    expect(onFiled).toHaveBeenCalledWith('r-1', 'c-new', true);
  });

  it('createAndFile passes a refused name through and files nothing', async () => {
    const { repo, store } = setup();
    await store.getState().open('r-1');
    const taken = new ConflictFailure('taken', 'name', ErrorMessageKey.collectionNameTaken);
    repo.create.mockResolvedValueOnce(fail(taken));
    expect(await store.getState().createAndFile('Soups')).toEqual(fail(taken));
    expect(repo.addRecipe).not.toHaveBeenCalled();
    expect(rows(store)).toHaveLength(2);
  });

  it('offer opens on the error, not on "make your first collection", when the collections could not be read', async () => {
    const { repo, store } = setup();
    repo.listChoices.mockResolvedValueOnce(fail(new NetworkFailure()));
    expect(await store.getState().offer('r-1')).toBe(true);
    expect(store.getState().isOpen).toBe(true);
    expect(store.getState().choices.status).toBe(StoreStatus.Error);
  });

  it('a collection made but not filed still shows, unticked, so a retry does not answer "taken"', async () => {
    const { repo, store } = setup();
    await store.getState().open('r-1');
    repo.addRecipe.mockResolvedValueOnce(fail(new NetworkFailure()));
    const result = await store.getState().createAndFile('Brunch');
    expect(result.ok).toBe(false);
    const first = loadedItems(store.getState().choices)[0];
    expect([first?.collection.name, first?.holdsRecipe]).toEqual(['Brunch', false]);
  });

  it('close hides the sheet but remembers the recipe', async () => {
    const { store } = setup();
    await store.getState().open('r-1');
    store.getState().close();
    expect(store.getState()).toMatchObject({ recipeId: 'r-1', isOpen: false });
  });

  it('clear forgets the recipe and the rows', async () => {
    const { store } = setup();
    await store.getState().open('r-1');
    store.getState().clear();
    expect(store.getState()).toMatchObject({ recipeId: null, isOpen: false, choices: { status: StoreStatus.Idle } });
    expect(store.getState().pending.size).toBe(0);
  });
});
