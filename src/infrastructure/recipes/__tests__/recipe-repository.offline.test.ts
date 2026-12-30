import { NetworkFailure, NotFoundFailure, UnknownFailure, type Failure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { RecipeNoteText } from '@domain/recipes/notes/recipe-note-text';
import type { KeyValueStoreInterface } from '@domain/storage/key-value-store-interface';
import { RECIPE_COPIES_STORAGE_KEY } from '@infrastructure/constants/storage';
import type { RecipeDto } from '@infrastructure/recipes/dtos/recipe-dto';
import { RecipeCopyStore } from '@infrastructure/recipes/offline/recipe-copy-store';
import { RecipeRepository } from '@infrastructure/recipes/recipe-repository';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';

const dtoOf = (id: string, over: Partial<RecipeDto> = {}): RecipeDto =>
  ({
    id, name: `Recipe ${id}`, cuisine: 'TURKISH', category: 'DESSERT', difficulty: 'EASY',
    ingredients: ['1 egg'], instructions: ['Cook.'], prepTimeMinutes: 5, cookTimeMinutes: 5, servings: 2,
    caloriesPerServing: 100, image: 'https://cdn.example.com/a.jpg', rating: 0, tags: [], mealType: [], ownerId: 'u1',
    createdAt: '2026-09-18T00:00:00.000Z', updatedAt: '2026-09-18T00:00:00.000Z', moderationStatus: 'approved',
    ...over,
  }) as RecipeDto;

const memoryStore = (): KeyValueStoreInterface => {
  const values = new Map<string, string>();
  return {
    getItem: async (key) => ok(values.get(key) ?? null),
    setItem: async (key, value) => {
      values.set(key, value);
      return ok(undefined);
    },
    removeItem: async (key) => {
      values.delete(key);
      return ok(undefined);
    },
  };
};

type Answer = Result<unknown, Failure>;
const offline: Answer = fail(new NetworkFailure('offline'));
const flush = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

const noteOf = (text: string): RecipeNoteText => {
  const note = RecipeNoteText.create(text);
  if (!note.ok) throw new Error('fixture note');
  return note.value;
};

const setup = (answer: (id: string) => Answer) => {
  const server = { answer };
  const request = jest.fn((config: { url: string }) => Promise.resolve(server.answer(config.url.split('/').at(-1) ?? '')));
  const copies = new RecipeCopyStore(memoryStore(), RECIPE_COPIES_STORAGE_KEY);
  return { server, request, copies, repo: new RecipeRepository(withHttpVerbs(request as never), undefined, copies) };
};

/** A cook with the recipe open yesterday got an error page in a kitchen with no signal. */
describe('opening a recipe without a connection', () => {
  it('opens a recipe this device opened before', async () => {
    const { server, repo } = setup((id) => ok(dtoOf(id)));
    await repo.getRecipe('a');
    await flush();
    server.answer = () => offline;

    const again = await repo.getRecipe('a');

    expect(again.ok && again.value.recipe.name).toBe('Recipe a');
    expect((await repo.getRecipe('never-opened')).ok).toBe(false);
  });

  it('opens a saved recipe that was only fetched ahead', async () => {
    const { server, repo, request } = setup((id) => ok(dtoOf(id)));
    await repo.keepOffline(['a', 'b']);
    await repo.keepOffline(['a', 'b']);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ params: { ahead: true } }));
    server.answer = () => offline;

    expect((await repo.getRecipe('b')).ok).toBe(true);
  });

  it('does not answer from the copy when the server refused, and forgets a recipe that is gone', async () => {
    const { server, repo, copies } = setup((id) => ok(dtoOf(id)));
    await repo.keepOffline(['a', 'b']);
    server.answer = (id) => fail(id === 'a' ? new NotFoundFailure('gone') : new UnknownFailure('500'));

    expect((await repo.getRecipe('a')).ok).toBe(false);
    expect((await repo.getRecipe('b')).ok).toBe(false);
    await flush();
    expect(await copies.find('a')).toBeNull();
    expect(await copies.find('b')).not.toBeNull();
  });

  it('passes over a deleted recipe while fetching ahead, but stops when the server is unreachable', async () => {
    const { server, repo, request, copies } = setup((id) => (id === 'a' ? fail(new NotFoundFailure('gone')) : ok(dtoOf(id))));
    await repo.keepOffline(['a', 'b']);
    expect(await copies.missing(['a', 'b'])).toEqual(['a']);
    request.mockClear();
    server.answer = () => offline;

    await repo.keepOffline(['c', 'd', 'e']);

    expect(request).toHaveBeenCalledTimes(1);
  });

  it('forgets a recipe its owner deleted', async () => {
    const { repo, copies } = setup((id) => ok(dtoOf(id)));
    await repo.keepOffline(['a']);

    await repo.deleteRecipe('a');
    await flush();

    expect(await copies.find('a')).toBeNull();
  });
});

/** The next person on this phone could open the last one's private note without a connection. */
describe('signing out while recipes are being kept', () => {
  const signOutDuring = async (work: (repo: RecipeRepository) => Promise<unknown>) => {
    let ended = 0;
    const copies = new RecipeCopyStore(memoryStore(), RECIPE_COPIES_STORAGE_KEY, { endedSessions: () => ended });
    const request = jest.fn(async (config: { url: string }) => {
      ended = 1;
      return ok(dtoOf(config.url.split('/').at(-1) ?? '', { myNote: 'mine' }));
    });
    await work(new RecipeRepository(withHttpVerbs(request as never), undefined, copies));
    await flush();
    return { copies, request };
  };

  it('drops the one on its way and asks for no more', async () => {
    const { copies, request } = await signOutDuring((repo) => repo.keepOffline(['a', 'b']));
    expect(request).toHaveBeenCalledTimes(1);
    expect(await copies.missing(['a', 'b'])).toEqual(['a', 'b']);
  });

  it('drops an opened recipe whose answer comes after it', async () => {
    const { copies } = await signOutDuring((repo) => repo.getRecipe('a'));
    expect(await copies.find('a')).toBeNull();
  });
});

describe('RecipeCopyStore', () => {
  it('keeps the newest hundred', async () => {
    const { copies } = setup(() => offline);
    await Promise.all(Array.from({ length: 101 }, (_, i) => copies.save(dtoOf(`r${String(i)}`))));

    expect(await copies.missing(['r0', 'r1', 'r100'])).toEqual(['r0']);
  });

  it.each(['not json', '{"id":"a"}', '[null, 3]'])('starts over from storage it cannot read (%s)', async (stored) => {
    const kv = memoryStore();
    await kv.setItem(RECIPE_COPIES_STORAGE_KEY, stored);
    const copies = new RecipeCopyStore(kv, RECIPE_COPIES_STORAGE_KEY);

    expect(await copies.find('a')).toBeNull();
    await copies.save(dtoOf('a'));
    expect(await copies.find('a')).not.toBeNull();
  });

  // A note changed at home was the old one again in a kitchen with no signal.
  it('shows the note as it was last saved or deleted, on that recipe only', async () => {
    const { server, repo, request } = setup((id) => ok(dtoOf(id, { myNote: 'old' })));
    await repo.getRecipe('a');
    await repo.getRecipe('b');
    const noteNow = async (id: string): Promise<string | undefined> => {
      const read = await repo.getRecipe(id);
      return read.ok ? read.value.myNote : 'unreadable';
    };

    await repo.saveRecipeNote('a', noteOf('less salt'));
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ method: 'PUT', url: '/recipes/a/note', data: { text: 'less salt' } }));
    await flush();
    server.answer = () => offline;
    expect(await noteNow('a')).toBe('less salt');
    expect((await repo.saveRecipeNote('a', noteOf('lost'))).ok).toBe(false);
    expect((await repo.deleteRecipeNote('a')).ok).toBe(false);
    expect(await noteNow('a')).toBe('less salt');

    server.answer = () => ok(undefined);
    await repo.deleteRecipeNote('a');
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ method: 'DELETE', url: '/recipes/a/note' }));
    await flush();
    server.answer = () => offline;
    expect(await noteNow('a')).toBeUndefined();
    expect(await noteNow('b')).toBe('old');
  });

  // A saved recipe opened in the old language in a kitchen with no signal.
  it('fetches the saved recipes ahead again once the language changed', async () => {
    let language = 'en';
    const request = jest.fn(async (config: { url: string }) => ok(dtoOf(config.url.split('/').at(-1) ?? '', { name: `Recipe ${language}` })));
    const copies = new RecipeCopyStore(memoryStore(), RECIPE_COPIES_STORAGE_KEY, undefined, () => language);
    const repo = new RecipeRepository(withHttpVerbs(request as never), undefined, copies);
    await repo.keepOffline(['a']);
    await repo.keepOffline(['a']);
    expect(request).toHaveBeenCalledTimes(1);

    language = 'ar';
    await repo.keepOffline(['a']);

    expect((await copies.find('a'))?.name).toBe('Recipe ar');
    expect(await copies.missing(['a'])).toEqual([]);
  });

  it('does not count a recipe the app reads for itself as a view', async () => {
    const { repo, request } = setup((id) => ok(dtoOf(id)));
    await repo.getRecipe('a');
    expect(request).toHaveBeenLastCalledWith(expect.not.objectContaining({ params: { ahead: true } }));
    await repo.getRecipe('a', false);
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ params: { ahead: true } }));
  });
});
