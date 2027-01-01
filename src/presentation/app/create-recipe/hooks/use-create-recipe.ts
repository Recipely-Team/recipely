import { useState } from 'react';
import { isString } from '@shared-kernel/core';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Crypto from 'expo-crypto';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { useEditableRecipe } from '@presentation/app/create-recipe/hooks/use-editable-recipe';
import { useRecipeGeneration } from '@presentation/app/create-recipe/hooks/session/use-recipe-generation';
import { useEditorPhotoRecovery } from '@presentation/app/create-recipe/hooks/session/use-editor-photo-recovery';
import { useRecipeSave } from '@presentation/app/create-recipe/hooks/use-recipe-save';
import type { UseCreateRecipeResult } from '@presentation/app/create-recipe/model/use-create-recipe-result';

/**
 * Assembles the create-recipe view model from the focused sub-hooks:
 * {@link useEditableRecipe} (form state), {@link useRecipeGeneration} (AI phase
 * flow + drafts), and {@link useRecipeSave} (private save). The screen renders the
 * returned state and dispatches its handlers.
 */
export const useCreateRecipe = (): UseCreateRecipeResult => {
  const insets = useSafeAreaInsets();
  const { hasTopNavigation } = useLayout();

  const params = useLocalSearchParams<{ draftId?: string; editRecipeId?: string }>();
  const draftId = isString(params.draftId) ? params.draftId : undefined;
  const editRecipeId = isString(params.editRecipeId) ? params.editRecipeId : undefined;

  // Stable UUID for a new draft; resumed drafts keep their own id.
  const [newDraftId] = useState(() => Crypto.randomUUID());
  const activeDraftId = draftId ?? newDraftId;

  const editable = useEditableRecipe();
  const generation = useRecipeGeneration({
    recipe: editable.recipe,
    setRecipe: editable.setRecipe,
    activeDraftId,
    draftId,
    editRecipeId,
  });
  const save = useRecipeSave({
    recipe: editable.recipe,
    activeDraftId,
    setFieldErrors: editable.setFieldErrors,
    editRecipeId,
    flushDraft: generation.flushDraft,
    stopAutosave: generation.stopAutosave,
    markSaved: generation.markSaved,
  });

  const onBeforePhotoPick = useEditorPhotoRecovery({
    recipe: editable.recipe,
    phase: generation.phase,
    activeDraftId,
    draftId,
    editRecipeId,
    flushDraft: generation.flushDraft,
    onStartBlank: generation.onStartBlank,
    onAddMedia: editable.onAddMedia,
    onOpenPhotos: editable.onOpenPhotos,
  });

  return {
    phase: generation.phase,
    importReview: generation.importReview,
    hasTopNavigation,
    insets,
    prompt: generation.prompt,
    generateError: generation.generateError,
    onChangePrompt: generation.onChangePrompt,
    onAppendChip: generation.onAppendChip,
    isDietLeftOut: generation.isDietLeftOut,
    onToggleDiet: generation.onToggleDiet,
    onGenerate: generation.onGenerate,
    onCancelGenerate: generation.onCancelGenerate,
    onStartBlank: generation.onStartBlank,
    onImportFromInstagram: generation.onImportFromInstagram,
    onImportFromFile: generation.onImportFromFile,
    onClose: generation.onClose,
    onGenerateAnother: generation.onGenerateAnother,
    latestDraft: generation.latestDraft,
    onResumeDraft: generation.onResumeDraft,
    genStep: generation.genStep,
    headerTitle: save.headerTitle,
    saveLabel: save.saveLabel,
    isSaving: save.isSaving,
    onSave: save.onSave,
    saveNow: save.saveNow,
    onSaveAndPublish: save.onSaveAndPublish,
    isEditingSaved: editRecipeId !== undefined,
    refining: generation.refining,
    recipe: editable.recipe,
    fieldErrors: editable.fieldErrors.fields,
    onUpdateField: editable.onUpdateField,
    onChangeIngredient: editable.onChangeIngredient,
    onRemoveIngredient: editable.onRemoveIngredient,
    onAppendIngredient: editable.onAppendIngredient,
    onAddIngredientAt: editable.onAddIngredientAt,
    onMoveIngredient: editable.onMoveIngredient,
    onRemoveIngredientGroup: editable.onRemoveIngredientGroup,
    onAddIngredientGroup: editable.onAddIngredientGroup,
    onChangeStep: editable.onChangeStep,
    onRemoveStep: editable.onRemoveStep,
    onAddStep: editable.onAddStep,
    onAppendStep: editable.onAppendStep,
    onOpenPhotos: editable.onOpenPhotos,
    chatHistory: generation.chatHistory,
    chatInput: generation.chatInput,
    onChangeChatInput: generation.onChangeChatInput,
    chatExpanded: generation.chatExpanded,
    onExpandChat: generation.onExpandChat,
    onCollapseChat: generation.onCollapseChat,
    canRegenerate: generation.canRegenerate,
    onRegenerate: generation.onRegenerate,
    onSubmitRefine: generation.onSubmitRefine,
    proposal: generation.proposal,
    onAcceptProposal: generation.onAcceptProposal,
    onRejectProposal: generation.onRejectProposal,
    photosOpen: editable.photosOpen,
    onClosePhotos: editable.onClosePhotos,
    onBeforePhotoPick,
    onAddMedia: editable.onAddMedia,
    onRemoveMedia: editable.onRemoveMedia,
    onSetCover: editable.onSetCover,
    exitOpen: generation.exitOpen,
    // Editing a saved recipe: the exit sheet's save is the PATCH save.
    onSaveDraftAndExit:
      editRecipeId === undefined
        ? generation.onSaveDraftAndExit
        : () => {
            generation.onKeepEditing();
            save.onSave();
          },
    onDiscardAndExit: generation.onDiscardAndExit,
    onKeepEditing: generation.onKeepEditing,
    saveError: save.saveError,
    onConfirmSaveError: save.onConfirmSaveError,
    onCloseSaveError: save.onCloseSaveError,
    saveIssue: save.saveIssue,
    onCloseSaveIssue: save.onCloseSaveIssue,
  };
};
