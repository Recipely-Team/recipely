/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockParams: { draftId?: string | string[]; editRecipeId?: string | string[] } = {};
const mockGeneration = {
  phase: 'prompt',
  flushDraft: jest.fn(),
  stopAutosave: jest.fn(),
  markSaved: jest.fn(),
  onSaveDraftAndExit: jest.fn(),
  onKeepEditing: jest.fn(),
  onDiscardAndExit: jest.fn(),
};
const mockSave = { headerTitle: 'New recipe', saveLabel: 'Save', isSaving: false, onSave: jest.fn() };
const mockUseRecipeGeneration = jest.fn((_args: unknown) => mockGeneration);
const mockUseRecipeSave = jest.fn((_args: unknown) => mockSave);

jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockParams }));
jest.mock('expo-crypto', () => {
  let n = 0;
  return { randomUUID: () => `uuid-${(n += 1)}` };
});
jest.mock('@presentation/app/create-recipe/hooks/use-editable-recipe', () => ({
  useEditableRecipe: () => ({ recipe: { title: 'Menemen' }, setRecipe: jest.fn(), setFieldErrors: jest.fn(), fieldErrors: { fields: { title: 'x' } } }),
}));
jest.mock('@presentation/app/create-recipe/hooks/session/use-recipe-generation', () => ({ useRecipeGeneration: (args: unknown) => mockUseRecipeGeneration(args) }));
jest.mock('@presentation/app/create-recipe/hooks/use-recipe-save', () => ({ useRecipeSave: (args: unknown) => mockUseRecipeSave(args) }));

import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useCreateRecipe } from '@presentation/app/create-recipe/hooks/use-create-recipe';

const lastGenerationArgs = (): { activeDraftId: string; draftId: string | undefined; editRecipeId: string | undefined } =>
  mockUseRecipeGeneration.mock.calls.at(-1)?.[0] as { activeDraftId: string; draftId: string | undefined; editRecipeId: string | undefined };

describe('useCreateRecipe', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
  });

  it('a brand-new recipe gets its own draft id, and keeps it across re-renders so autosave never forks the draft', () => {
    const handle = renderHookIn(() => useCreateRecipe());
    const first = lastGenerationArgs().activeDraftId;
    handle.rerender();
    expect(first).toMatch(/^uuid-/);
    expect(lastGenerationArgs().activeDraftId).toBe(first);
    expect(lastGenerationArgs().draftId).toBeUndefined();
    expect(handle.current.isEditingSaved).toBe(false);
  });

  it('resuming a draft keeps the draft id from the route, not a fresh one', () => {
    mockParams = { draftId: 'draft-7' };
    renderHookIn(() => useCreateRecipe());
    expect(lastGenerationArgs()).toMatchObject({ activeDraftId: 'draft-7', draftId: 'draft-7' });
  });

  it('ignores a repeated route param (an array) instead of treating it as an id', () => {
    mockParams = { draftId: ['a', 'b'], editRecipeId: ['c'] };
    const handle = renderHookIn(() => useCreateRecipe());
    expect(lastGenerationArgs().draftId).toBeUndefined();
    expect(lastGenerationArgs().editRecipeId).toBeUndefined();
    expect(handle.current.isEditingSaved).toBe(false);
  });

  it('exiting a new recipe offers to save the draft', () => {
    const handle = renderHookIn(() => useCreateRecipe());
    handle.current.onSaveDraftAndExit();
    expect(mockGeneration.onSaveDraftAndExit).toHaveBeenCalledTimes(1);
    expect(mockSave.onSave).not.toHaveBeenCalled();
  });

  it('exiting an edit of a saved recipe saves the changes to that recipe instead of a draft', () => {
    mockParams = { editRecipeId: 'recipe-3' };
    const handle = renderHookIn(() => useCreateRecipe());
    handle.current.onSaveDraftAndExit();
    expect(handle.current.isEditingSaved).toBe(true);
    expect(mockSave.onSave).toHaveBeenCalledTimes(1);
    expect(mockGeneration.onKeepEditing).toHaveBeenCalledTimes(1);
    expect(mockGeneration.onSaveDraftAndExit).not.toHaveBeenCalled();
  });

  it('exposes the form errors by field and the editable recipe the sub-hooks share', () => {
    const handle = renderHookIn(() => useCreateRecipe());
    expect(handle.current.fieldErrors).toEqual({ title: 'x' });
    expect(handle.current.recipe).toEqual({ title: 'Menemen' });
  });
});
