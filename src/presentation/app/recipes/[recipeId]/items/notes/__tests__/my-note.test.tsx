/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockErrorToast = jest.fn();
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: (failure: unknown) => mockErrorToast(failure) }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail } from '@core/result/result-helpers';
import { FakeRecipeRepository } from '@application/__fixtures__/fake-recipe-repository';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { recipeNoteStoreOf } from '@application/__fixtures__/recipe-note-store-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { StoreStatus } from '@application/store/store-status';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import { useAssistantRecipeNote } from '@presentation/app/recipes/[recipeId]/hooks/notes/use-assistant-recipe-note';
import { MyNote } from '@presentation/app/recipes/[recipeId]/items/notes/my-note';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { isLabelDisabled, pressByText, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { userOf } from '@presentation/base/test-support/user-of';
import { t } from '@presentation/i18n';

const setup = ({ myNote, isGuest = false, repo = new FakeRecipeRepository(), fetchedAt = 0 }: { myNote?: string; isGuest?: boolean; repo?: FakeRecipeRepository; fetchedAt?: number } = {}) => {
  const loaded = { status: StoreStatus.Loaded, recipe: recipeEntityOf(), likedByMe: false, fetchedAt, ...(myNote === undefined ? {} : { myNote }) };
  const stores = {
    authStore: authStoreOf(isGuest ? null : userOf()),
    recipeDetailStore: createStore(() => ({ byId: { 'recipe-1': loaded } })),
    recipeNoteStore: recipeNoteStoreOf(repo),
  } as unknown as Partial<ApplicationStores>;
  return { repo, stores };
};
const mount = (options: Parameters<typeof setup>[0] = {}) => {
  const { repo, stores } = setup(options);
  return { repo, ...renderComponent(<MyNote recipeId="recipe-1" />, stores) };
};
const press = async (root: ReturnType<typeof mount>['root'], label: string): Promise<void> => {
  await act(async () => pressByText(root, label));
};

describe('MyNote', () => {
  beforeEach(() => mockErrorToast.mockClear());

  it('shows a guest nothing', () => {
    expect(textContent(mount({ isGuest: true }).root)).toEqual([]);
  });

  it('writes a first note, shows it, then deletes it', async () => {
    const { root, repo } = mount();
    await press(root, t().recipeNote.add);
    expect(textContent(root)).not.toContain(t().recipeNote.delete);
    act(() => typeIntoLabel(root, t().recipeNote.title, 'less salt'));
    await press(root, t().recipeNote.save);

    expect(textContent(root)).toEqual(expect.arrayContaining(['less salt', t().recipeNote.onlyYou]));

    await press(root, t().recipeNote.edit);
    await press(root, t().recipeNote.delete);

    expect(textContent(root)).toContain(t().recipeNote.add);
    expect(repo.noteCalls.map(({ text }) => text)).toEqual(['less salt', null]);
  });

  it('has nothing to save until the words change, and counts down only near the limit', async () => {
    const { root } = mount({ myNote: 'less salt' });
    await press(root, t().recipeNote.edit);
    expect(isLabelDisabled(root, t().recipeNote.save)).toBe(true);
    expect(textContent(root).join('|')).not.toContain('950');

    act(() => typeIntoLabel(root, t().recipeNote.title, 'x'.repeat(950)));

    expect(isLabelDisabled(root, t().recipeNote.save)).toBe(false);
    expect(textContent(root)).toContain(t().recipeNote.left.replace('{n}', '50'));
  });

  // A note typed in a kitchen with no signal was gone with the sheet.
  it('keeps the sheet and the words when saving fails', async () => {
    const offline = new NetworkFailure('offline');
    const { root } = mount({ repo: new FakeRecipeRepository({ recipeNoteResult: fail(offline) }) });
    await press(root, t().recipeNote.add);
    act(() => typeIntoLabel(root, t().recipeNote.title, 'less salt'));
    await press(root, t().recipeNote.save);

    expect(mockErrorToast).toHaveBeenCalledWith(offline);
    expect(root.findAll((n) => n.props['value'] === 'less salt')).not.toHaveLength(0);
  });

  it("takes the server's note once the recipe was fetched after the last change here", () => {
    const { stores } = setup({ myNote: 'from the web', fetchedAt: 2 });
    const noteStore = stores.recipeNoteStore;
    if (noteStore === undefined) throw new Error('fixture store');
    noteStore.setState({ edits: { 'recipe-1': { text: 'older', at: 1 } } });
    expect(textContent(renderComponent(<MyNote recipeId="recipe-1" />, stores).root)).toContain('from the web');
  });
});

describe('the note by voice', () => {
  const run = async (options: Parameters<typeof setup>[0], arg?: string) => {
    const { repo, stores } = setup(options);
    const { registry } = renderAssistantHook(() => useAssistantRecipeNote('recipe-1'), stores);
    let result: unknown;
    await act(async () => {
      result = await registry.run(AssistantAction.SetRecipeNote, arg);
    });
    return { result, repo };
  };

  it('writes the whole note, and no words clears it', async () => {
    expect((await run({}, 'less salt')).repo.noteCalls).toEqual([{ recipeId: 'recipe-1', text: 'less salt' }]);
    expect((await run({})).repo.noteCalls).toEqual([{ recipeId: 'recipe-1', text: null }]);
  });

  it('never claims a note it could not write', async () => {
    expect((await run({ isGuest: true }, 'x')).result).toMatchObject({ ok: false, error: AssistantActionError.SignedOut });
    const repo = new FakeRecipeRepository({ recipeNoteResult: fail(new NetworkFailure('offline')) });
    expect((await run({ repo }, 'x')).result).toMatchObject({ ok: false, error: AssistantActionError.Failed });
  });
});
