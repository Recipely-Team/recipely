import { RoutePaths } from '@presentation/base/constants';
import { useStore } from 'zustand';
import { useRecoveredPhotos } from '@presentation/base/hooks/photo-pick/use-recovered-photos';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { recoveredPhotosStore } from '@presentation/base/photo-pick/recovered-photos-store';
import { MediaType } from '@domain/recipes/media/media-type';
import type { MediaItem } from '@domain/recipes/media/media-item';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { editableHasContent } from '@presentation/app/create-recipe/model/drafting/editable-has-content';
import type { EditorPickTarget } from '@presentation/app/create-recipe/model/photos/editor-pick-target';
import { shrinkToMedia } from '@presentation/app/create-recipe/model/photos/shrink-to-media';
import { isHostedMedia } from '@presentation/app/create-recipe/model/saving/is-hosted-media';
import { PhaseType } from '@presentation/app/create-recipe/model/phase-type';

interface UseEditorPhotoRecoveryArgs {
  recipe: EditableRecipe;
  phase: PhaseType;
  /** The draft this screen writes to, whether or not it was opened from one. */
  activeDraftId: string;
  /** The draft the screen was opened on. */
  draftId: string | undefined;
  editRecipeId: string | undefined;
  flushDraft: () => Promise<void>;
  onStartBlank: () => void;
  onAddMedia: (items: MediaItem[]) => void;
  onOpenPhotos: () => void;
}

/**
 * Keeps the recipe being written, and its photo, when Android closes the app
 * while the camera or gallery is open.
 *
 * @remarks
 * - **Before the picker opens** the draft is written now rather than on the
 *   autosave timer, which stops while the app is in the background.
 * - **Photos still on the phone travel in the note**: a draft only holds the
 *   uploaded ones. A recipe with no words yet has no draft at all, and comes
 *   back as a blank recipe holding them.
 * - **A draft that cannot be opened gives its photo to a blank recipe**, so the
 *   photo never waits for a screen that is not coming.
 * - **After a restart** the photo waits for the draft to load, joins the others
 *   and the photo sheet opens again, where the user left.
 * - **Unsaved text in a published recipe's edit is not kept**: that screen has
 *   no draft. The photo itself still comes back.
 */
export const useEditorPhotoRecovery = (args: UseEditorPhotoRecoveryArgs): (() => EditorPickTarget) => {
  const { recipe, phase, activeDraftId, draftId, editRecipeId } = args;
  // The draft the photo was for, when it could not be opened and the screen fell back to a new recipe.
  const unreadDraftId = useStore(recoveredPhotosStore, ({ waiting }) =>
    waiting !== null && waiting.note.subjectId !== null && waiting.note.route === RoutePaths.resumeDraft(waiting.note.subjectId)
      ? waiting.note.subjectId
      : null,
  );

  useRecoveredPhotos(
    PhotoPickPurpose.RecipeEditor,
    editRecipeId ?? draftId ?? (phase === PhaseType.Prompt ? unreadDraftId : null),
    ({ note, photos }) => {
      if (phase === PhaseType.Prompt) args.onStartBlank();
      const kept = note.keptUris.map((url) => ({ type: MediaType.Image, url }));
      void shrinkToMedia(photos).then((items) => args.onAddMedia([...kept, ...items]));
      args.onOpenPhotos();
    },
    phase === PhaseType.Preview || phase === PhaseType.Prompt,
  );

  return () => {
    const keptUris = recipe.media.filter((item) => !isHostedMedia(item)).map((item) => item.url);
    if (editRecipeId !== undefined) return { route: RoutePaths.editRecipe(editRecipeId), subjectId: editRecipeId, keptUris };
    if (!editableHasContent(recipe)) return { route: RoutePaths.createRecipe, subjectId: null, keptUris };
    void args.flushDraft();
    return { route: RoutePaths.resumeDraft(activeDraftId), subjectId: activeDraftId, keptUris };
  };
};
