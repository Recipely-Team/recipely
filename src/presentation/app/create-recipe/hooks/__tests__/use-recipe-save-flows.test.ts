/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockPublish = jest.fn(async () => undefined);
jest.mock('@presentation/base/hooks/recipes/use-publish-recipe', () => ({ usePublishRecipe: () => ({ publish: mockPublish }) }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showSuccessToast: jest.fn() }));
jest.mock('@presentation/base/errors/failure-reporter', () => ({ FailureReporter: { report: jest.fn(), trail: jest.fn() } }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure, ValidationFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';
import { emptyEditable } from '@presentation/app/create-recipe/model/drafting/empty-editable';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { useRecipeSave } from '@presentation/app/create-recipe/hooks/use-recipe-save';

const FILLED: EditableRecipe = { ...emptyEditable(), name: 'Mercimek Çorbası', ingredients: ['1 su bardağı mercimek'], instructions: ['Pişir'] };

interface Options {
  recipe?: EditableRecipe;
  editRecipeId?: string;
  createState?: unknown;
  edit?: jest.Mock;
  isEditingBusy?: boolean;
}

const mount = (options: Options = {}) => {
  const created = recipeEntityOf({ id: 'new-1' });
  const authoring = {
    createState: options.createState ?? { status: StoreStatus.Success, recipe: created },
    createRecipe: jest.fn(async () => undefined),
    resetCreateState: jest.fn(),
  };
  const recipeAuthoringStore = createStore(() => authoring);
  const deleteDraft = jest.fn(async () => undefined);
  const draftsStore = createStore(() => ({ deleteDraft }));
  const edit = options.edit ?? jest.fn(async () => null as unknown);
  const recipePublishingStore = createStore(() => ({ isBusy: options.isEditingBusy ?? false, edit }));
  const callbacks = { setFieldErrors: jest.fn(), flushDraft: jest.fn(async () => undefined), stopAutosave: jest.fn(), markSaved: jest.fn() };
  const hook = renderHookIn(
    () => useRecipeSave({ recipe: options.recipe ?? FILLED, activeDraftId: 'draft-1', editRecipeId: options.editRecipeId, ...callbacks }),
    { recipeAuthoringStore, draftsStore, recipePublishingStore } as unknown as Partial<ApplicationStores>,
  );
  return { hook, authoring, deleteDraft, edit, ...callbacks };
};

const save = (hook: ReturnType<typeof mount>['hook']) => act(async () => hook.current.onSave());

describe('useRecipeSave flows', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouter.canGoBack.mockReturnValue(true);
  });

  describe('what must be written before saving', () => {
    it('asks for the name and the ingredients and saves nothing when both are missing', async () => {
      const { hook, authoring, flushDraft, setFieldErrors } = mount({ recipe: emptyEditable() });

      await save(hook);

      expect(setFieldErrors).toHaveBeenLastCalledWith({
        fields: { name: t().createRecipe.nameRequired, ingredients: t().createRecipe.ingredientsRequired },
        unmatched: [],
      });
      expect(hook.current.saveIssue).toBe(t().createRecipe.missing);
      expect(authoring.createRecipe).not.toHaveBeenCalled();
      expect(flushDraft).not.toHaveBeenCalled();
    });

    it('asks only for the name when that is what is missing', async () => {
      const { hook, setFieldErrors } = mount({ recipe: { ...FILLED, name: '   ' } });

      await save(hook);

      expect(setFieldErrors).toHaveBeenLastCalledWith({ fields: { name: t().createRecipe.nameRequired }, unmatched: [] });
    });

    it('does not count group headings as ingredients', async () => {
      const { hook, authoring } = mount({ recipe: { ...FILLED, ingredients: ['# Çorba için'] } });

      await save(hook);

      expect(authoring.createRecipe).not.toHaveBeenCalled();
      expect(hook.current.saveIssue).toBe(t().createRecipe.missing);
    });
  });

  describe('creating', () => {
    it('writes the pending draft first, creates, retires the draft and opens the new recipe', async () => {
      const { hook, authoring, flushDraft, deleteDraft, stopAutosave, markSaved } = mount();

      await save(hook);

      expect(flushDraft).toHaveBeenCalled();
      expect(authoring.createRecipe).toHaveBeenCalled();
      expect(stopAutosave).toHaveBeenCalled();
      expect(deleteDraft).toHaveBeenCalledWith('draft-1');
      expect(markSaved).toHaveBeenCalled();
      expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.recipeDetail('new-1'));
      expect(showSuccessToast).toHaveBeenCalledWith(t().createRecipe.savedPrivately);
    });

    it('does not publish when the save was refused', async () => {
      const { hook } = mount({ recipe: emptyEditable() });

      await act(async () => hook.current.onSaveAndPublish());

      expect(mockPublish).not.toHaveBeenCalled();
      expect(mockRouter.replace).not.toHaveBeenCalled();
    });

    // The button is off while a save runs; a spoken "save it" is not, and made a second recipe.
    it('creates one recipe when "save it" is said while the Save button is already working', async () => {
      const { hook, authoring } = mount();

      await act(async () => {
        hook.current.onSave();
        await hook.current.saveNow();
      });

      expect(authoring.createRecipe).toHaveBeenCalledTimes(1);
      expect(mockRouter.replace).toHaveBeenCalledTimes(1);
      expect(showSuccessToast).toHaveBeenCalledTimes(1);
    });

    it('publishes the new recipe too when asked to save and publish', async () => {
      const { hook } = mount();

      await act(async () => hook.current.onSaveAndPublish());

      expect(mockPublish).toHaveBeenCalledWith('new-1');
      expect(showSuccessToast).not.toHaveBeenCalled();
    });

    it('shows a dialog, keeps the draft and the autosave, when the server refused for a reason that is not the text', async () => {
      const failure = new NetworkFailure('offline');
      const { hook, authoring, deleteDraft, stopAutosave, setFieldErrors } = mount({ createState: { status: StoreStatus.Error, failure } });

      await save(hook);

      expect(hook.current.saveError).not.toBeNull();
      expect(setFieldErrors).toHaveBeenLastCalledWith({ fields: {}, unmatched: [] });
      expect(authoring.resetCreateState).toHaveBeenCalled();
      expect(deleteDraft).not.toHaveBeenCalled();
      expect(stopAutosave).not.toHaveBeenCalled();
      expect(mockRouter.replace).not.toHaveBeenCalled();
    });

    it('marks the offending fields when the server refused the text', async () => {
      const failure = new ValidationFailure('name: too short; ingredients: required');
      const { hook, setFieldErrors } = mount({ createState: { status: StoreStatus.Error, failure } });

      await save(hook);

      expect(setFieldErrors).toHaveBeenLastCalledWith({ fields: { name: 'too short', ingredients: 'required' }, unmatched: [] });
      expect(hook.current.saveIssue).not.toBeNull();
      expect(hook.current.saveError).toBeNull();
    });

    it('does nothing further when the store ended in neither success nor failure', async () => {
      const { hook, deleteDraft } = mount({ createState: { status: StoreStatus.Idle } });

      await save(hook);

      expect(deleteDraft).not.toHaveBeenCalled();
      expect(mockRouter.replace).not.toHaveBeenCalled();
      expect(hook.current.saveError).toBeNull();
    });

    it('retries the save from the error dialog, and can close it without retrying', async () => {
      const failure = new NetworkFailure('offline');
      const { hook, authoring } = mount({ createState: { status: StoreStatus.Error, failure } });
      await save(hook);

      act(() => hook.current.onCloseSaveError());
      expect(hook.current.saveError).toBeNull();
      expect(authoring.createRecipe).toHaveBeenCalledTimes(1);

      await save(hook);
      await act(async () => hook.current.onConfirmSaveError());
      expect(authoring.createRecipe).toHaveBeenCalledTimes(3);
    });

    it('can close the problem dialog about the text', async () => {
      const { hook } = mount({ recipe: emptyEditable() });
      await save(hook);

      act(() => hook.current.onCloseSaveIssue());

      expect(hook.current.saveIssue).toBeNull();
    });
  });

  describe('editing a saved recipe', () => {
    it('saves the change in place and goes back to the recipe page it came from', async () => {
      const { hook, edit, authoring, flushDraft } = mount({ editRecipeId: 'soup' });

      await save(hook);

      expect(edit).toHaveBeenCalledWith('soup', expect.objectContaining({ name: { en: 'Mercimek Çorbası' } }));
      expect(authoring.createRecipe).not.toHaveBeenCalled();
      expect(flushDraft).not.toHaveBeenCalled();
      expect(mockRouter.back).toHaveBeenCalled();
      expect(mockRouter.replace).not.toHaveBeenCalled();
    });

    it('opens the recipe page instead when there is nothing to go back to', async () => {
      mockRouter.canGoBack.mockReturnValue(false);
      const { hook } = mount({ editRecipeId: 'soup' });

      await save(hook);

      expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.recipeDetail('soup'));
    });

    it('stays in the editor and shows why when the change was refused', async () => {
      const { hook } = mount({ editRecipeId: 'soup', edit: jest.fn(async () => new NetworkFailure('offline')) });

      await save(hook);

      expect(hook.current.saveError).not.toBeNull();
      expect(mockRouter.back).not.toHaveBeenCalled();
      expect(showSuccessToast).not.toHaveBeenCalled();
    });

    it('titles the page for editing, and says saving while the change is in flight', () => {
      const editing = mount({ editRecipeId: 'soup', isEditingBusy: true }).hook.current;
      const creating = mount().hook.current;

      expect(editing).toMatchObject({ headerTitle: t().createRecipe.editTitle, saveLabel: t().createRecipe.saving, isSaving: true });
      expect(creating).toMatchObject({ headerTitle: t().createRecipe.previewTitle, saveLabel: t().createRecipe.save, isSaving: false });
    });
  });
});
