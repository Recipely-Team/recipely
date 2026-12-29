import { NetworkFailure } from '@core/failure';
import { fail } from '@core/result/result-helpers';
import { FakeRecipeRepository } from '@application/__fixtures__/fake-recipe-repository';
import { recipeNoteStoreOf } from '@application/__fixtures__/recipe-note-store-of';
import { RecipeNoteText } from '@domain/recipes/notes/recipe-note-text';

describe('recipeNoteStore', () => {
  it('saves the note trimmed, then remembers it was deleted', async () => {
    const repo = new FakeRecipeRepository();
    const store = recipeNoteStoreOf(repo);

    expect(await store.getState().save('r1', '  less salt ')).toBeNull();
    expect(store.getState().edits['r1']?.text).toBe('less salt');
    expect(await store.getState().remove('r1')).toBeNull();
    expect(store.getState().edits['r1']?.text).toBeNull();
    expect(repo.noteCalls).toEqual([{ recipeId: 'r1', text: 'less salt' }, { recipeId: 'r1', text: null }]);
  });

  it.each(['   ', 'x'.repeat(RecipeNoteText.maxLength + 1)])('refuses a note that is blank or too long without asking the server', async (text) => {
    const repo = new FakeRecipeRepository();
    expect(await recipeNoteStoreOf(repo).getState().save('r1', text)).not.toBeNull();
    expect(repo.noteCalls).toHaveLength(0);
  });

  it('keeps what it had when the server cannot be reached', async () => {
    const offline = new NetworkFailure('offline');
    const store = recipeNoteStoreOf(new FakeRecipeRepository({ recipeNoteResult: fail(offline) }));
    expect(await store.getState().save('r1', 'less salt')).toBe(offline);
    expect(await store.getState().remove('r1')).toBe(offline);
    expect(store.getState().edits).toEqual({});
  });

  // One account's private note must not show to the next person on the phone.
  it('drops an answer that lands after a sign-out', async () => {
    const store = recipeNoteStoreOf();
    const saving = store.getState().save('r1', 'mine');
    const removing = store.getState().remove('r2');
    store.getState().clear();
    await Promise.all([saving, removing]);
    expect(store.getState().edits).toEqual({});
  });
});
