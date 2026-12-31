import { useCallback, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { StoreStatus } from '@application/store/store-status';
import { type Href, useRouter } from 'expo-router';
import { useStores } from '@presentation/bootstrap/use-stores';
import { getLocale, useTranslations } from '@presentation/i18n';
import { failureKeyMessage, failureToastMessage } from '@presentation/base/errors/failure-lookups';
import { FailureReporter } from '@presentation/base/errors/failure-reporter';
import { type Failure, Numbers } from '@shared-kernel/core';
import { ValidationFailure } from '@core/failure';
import { IngredientList } from '@domain/recipes/ingredients/ingredient-list';
import { buildCreateInput } from '@presentation/app/create-recipe/model/saving/build-recipe-input';
import { buildEditInput } from '@presentation/app/create-recipe/model/saving/build-edit-input';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { usePublishRecipe } from '@presentation/base/hooks/recipes/use-publish-recipe';
import { mapFieldErrorsToInputs, NO_CREATE_RECIPE_FIELD_ERRORS } from '@presentation/app/create-recipe/model/validation/map-field-errors-to-inputs';
import type { CreateRecipeFieldErrors } from '@presentation/app/create-recipe/model/validation/create-recipe-field-errors';
import { RoutePaths } from '@presentation/base/constants';

import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';

/** Where a refused publish is filed, on the crash list and in analytics. */
const PUBLISH_CONTEXT = 'CreateRecipe.publish';

interface UseRecipeSaveArgs {
  recipe: EditableRecipe;
  activeDraftId: string;
  setFieldErrors: (errors: CreateRecipeFieldErrors) => void;
  /** Set when the editor was opened on a private recipe: saving goes through PATCH. */
  editRecipeId: string | undefined;
  /** Writes a pending draft autosave now, so `fromDraftId` names a draft that exists. */
  flushDraft: () => Promise<void>;
  /** Stops autosaving for good; called before the saved draft is retired. */
  stopAutosave: () => void;
  /** Tells the leave guard a save is navigating away, so it does not ask to keep the draft. */
  markSaved: () => void;
}

/**
 * Saves the recipe in the editor — always privately.
 *
 * @remarks
 * - **Save first, publish later.** The button is a lock and "Save"; there is no
 *   save-and-publish shortcut for a tap. A new recipe is created private, an
 *   opened private recipe is saved through PATCH, and either way the user lands
 *   on its page with a toast saying only they can see it. Publishing happens
 *   there, from the owner's status panel.
 * - **The assistant's publish is save, then publish** — a spoken "yayınla" asks
 *   for both, and the publish toast says where the recipe landed.
 * - **Every rejected save is a dialog**, never a toast: a positional message can
 *   sit off-screen on a long editor. Validation failures also bind their field
 *   errors to the inputs; copy always comes from the localized key/code tiers.
 */
export const useRecipeSave = ({
  recipe,
  activeDraftId,
  setFieldErrors,
  editRecipeId,
  flushDraft,
  stopAutosave,
  markSaved,
}: UseRecipeSaveArgs) => {
  const t = useTranslations();
  const router = useRouter();
  const { recipeAuthoringStore, draftsStore, recipePublishingStore } = useStores();
  const createState = useStore(recipeAuthoringStore, (s) => s.createState);
  const isEditing = useStore(recipePublishingStore, (s) => s.isBusy);
  const { publish } = usePublishRecipe();

  const savingRef = useRef<Promise<string | null> | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveIssue, setSaveIssue] = useState<string | null>(null);

  // Every rejected save is a dialog (a toast can sit off-screen); validation also marks the fields.
  const surfaceSaveFailure = useCallback(
    (failure: Failure): void => {
      // Reported as well as shown.
      FailureReporter.report(failure, PUBLISH_CONTEXT);
      if (!(failure instanceof ValidationFailure)) {
        setFieldErrors(NO_CREATE_RECIPE_FIELD_ERRORS);
        setSaveError(failureToastMessage(t, failure));
        return;
      }
      setFieldErrors(mapFieldErrorsToInputs(failure.fieldErrors()));
      setSaveIssue(failureKeyMessage(t, failure) ?? failureToastMessage(t, failure));
    },
    [setFieldErrors, t],
  );

  const clearSaveFeedback = (): void => {
    setSaveIssue(null);
    setFieldErrors(NO_CREATE_RECIPE_FIELD_ERRORS);
  };

  const hasRequiredText = (): boolean => {
    const isNameEmpty = recipe.name.trim().length === Numbers.zero;
    // A recipe of group headings only has no ingredients.
    const areIngredientsEmpty = IngredientList.of(recipe.ingredients).filledCount === Numbers.zero;
    if (isNameEmpty || areIngredientsEmpty) {
      const fields: CreateRecipeFieldErrors['fields'] = {};
      if (isNameEmpty) fields.name = t.createRecipe.nameRequired;
      if (areIngredientsEmpty) fields.ingredients = t.createRecipe.ingredientsRequired;
      setFieldErrors({ fields, unmatched: [] });
      setSaveIssue(t.createRecipe.missing);
      return false;
    }
    return true;
  };

  /** Saves privately — create, or PATCH when editing — and answers with the recipe id. */
  const persist = async (): Promise<string | null> => {
    clearSaveFeedback();
    if (!hasRequiredText()) return null;
    if (editRecipeId !== undefined) {
      const failure = await recipePublishingStore
        .getState()
        .edit(editRecipeId, buildEditInput(recipe, getLocale()));
      if (failure !== null) {
        surfaceSaveFailure(failure);
        return null;
      }
      return editRecipeId;
    }
    // The server reads the draft behind `fromDraftId` for provenance; it has to exist first.
    await flushDraft();
    // A photo is not required: a recipe written out in full saves without one.
    await recipeAuthoringStore
      .getState()
      .createRecipe(buildCreateInput(recipe, getLocale(), activeDraftId));
    const state = recipeAuthoringStore.getState().createState;
    if (state.status === StoreStatus.Success) {
      const newRecipeId = state.recipe.id;
      stopAutosave();
      recipeAuthoringStore.getState().resetCreateState();
      // Fallback for an older backend; the server retires the draft itself (fromDraftId).
      await draftsStore.getState().deleteDraft(activeDraftId);
      return newRecipeId;
    }
    if (state.status === StoreStatus.Error) {
      surfaceSaveFailure(state.failure);
      recipeAuthoringStore.getState().resetCreateState();
    }
    return null;
  };

  const openSaved = useCallback(
    (recipeId: string): void => {
      // Leaving the editor now is the save landing, not work to question — let the guard pass.
      markSaved();
      // Opened from the recipe page: go back rather than stack a copy.
      if (editRecipeId !== undefined && router.canGoBack()) {
        router.back();
        return;
      }
      router.replace(RoutePaths.recipeDetail(recipeId) as Href);
    },
    [router, editRecipeId, markSaved],
  );

  /** A save asked for while one is on its way joins it: the button is off then, a spoken "save" is not. */
  const saveOnce = (): Promise<string | null> => {
    if (savingRef.current !== null) return savingRef.current;
    const saving = persist()
      .then((recipeId) => {
        if (recipeId !== null) openSaved(recipeId);
        return recipeId;
      })
      .finally(() => {
        savingRef.current = null;
      });
    savingRef.current = saving;
    return saving;
  };

  const saveNow = async (): Promise<boolean> => {
    const isJoining = savingRef.current !== null;
    const recipeId = await saveOnce();
    if (recipeId !== null && !isJoining) showSuccessToast(t.createRecipe.savedPrivately);
    return recipeId !== null;
  };

  const onSave = (): void => {
    void saveNow();
  };

  const onSaveAndPublish = (): void => {
    void (async () => {
      const recipeId = await saveOnce();
      if (recipeId === null) return;
      await publish(recipeId);
    })();
  };

  const isSaving = createState.status === StoreStatus.Creating || isEditing;
  const headerTitle =
    editRecipeId === undefined ? t.createRecipe.previewTitle : t.createRecipe.editTitle;
  const saveLabel = isSaving ? t.createRecipe.saving : t.createRecipe.save;

  return {
    onSave,
    saveNow,
    onSaveAndPublish,
    isSaving,
    saveLabel,
    headerTitle,
    saveError,
    onConfirmSaveError: () => {
      setSaveError(null);
      onSave();
    },
    onCloseSaveError: () => setSaveError(null),
    saveIssue,
    onCloseSaveIssue: () => setSaveIssue(null),
  };
};
