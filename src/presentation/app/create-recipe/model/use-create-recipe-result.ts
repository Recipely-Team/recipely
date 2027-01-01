import type { EdgeInsets } from 'react-native-safe-area-context';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { type PhaseType } from '@presentation/app/create-recipe/model/phase-type';
import type { CreateRecipeFieldErrors } from '@presentation/app/create-recipe/model/validation/create-recipe-field-errors';
import type { ChatMessage } from '@domain/drafts/chat-message';
import type { RecipeDraft } from '@domain/drafts/recipe-draft';
import type { EditorPickTarget } from '@presentation/app/create-recipe/model/photos/editor-pick-target';
import type { MediaItem } from '@domain/recipes/media/media-item';
import type { RefineProposal } from '@presentation/app/create-recipe/model/refine/refine-proposal';
import type { ImportReview } from '@presentation/app/create-recipe/model/review/import-review';

/** View model returned by {@link useCreateRecipe} for the create-recipe screen. */
export interface UseCreateRecipeResult {
  phase: PhaseType;
  hasTopNavigation: boolean;
  insets: EdgeInsets;

  // Prompt phase.
  prompt: string;
  /** Inline copy for a failed generate run, shown under the prompt input. */
  generateError: string | null;
  onChangePrompt: (value: string) => void;
  onAppendChip: (chip: string) => void;
  isDietLeftOut: boolean;
  onToggleDiet: () => void;
  onGenerate: () => void;
  /** Stops waiting for the model and returns to the prompt, the text kept; a late answer is dropped. */
  onCancelGenerate: () => void;
  onStartBlank: () => void;
  onImportFromInstagram: () => void;
  /** Opens the import screen asking for photos or a PDF of a written recipe. */
  onImportFromFile: () => void;
  /**
   * Leaves the flow, or opens the exit sheet when there is work to decide
   * about. Returns true in the second case — the assistant's `goBack` reports
   * a pending question rather than announcing it left.
   */
  onClose: () => boolean;
  /**
   * Starts the recipe the user asked for while this draft was open, after the
   * exit question has an answer. Returns whether it ASKED rather than started.
   */
  onGenerateAnother: (prompt: string) => boolean;
  latestDraft: RecipeDraft | null;
  onResumeDraft: () => void;

  // Generating phase.
  genStep: number;

  // Header.
  headerTitle: string;
  saveLabel: string;
  isSaving: boolean;
  /** Saves privately and opens the recipe's page. */
  onSave: () => void;
  /** The same private save, answering whether it landed: the assistant tells the user. */
  saveNow: () => Promise<boolean>;
  /** The assistant's publish: the same private save, then the publish request. */
  onSaveAndPublish: () => void;
  /** True when the editor was opened on a saved private recipe (PATCH, no photos here). */
  isEditingSaved: boolean;

  // Preview editor.
  /** An imported draft's note, source and guessed lines; null otherwise. */
  importReview: ImportReview | null;
  refining: boolean;
  recipe: EditableRecipe;
  fieldErrors: CreateRecipeFieldErrors['fields'];
  onUpdateField: <K extends keyof EditableRecipe>(key: K, value: EditableRecipe[K]) => void;
  onChangeIngredient: (index: number, value: string) => void;
  onRemoveIngredient: (index: number) => void;
  /** Appends a row that already has its text — the assistant's path. */
  onAppendIngredient: (value: string) => void;
  onAddIngredientAt: (index: number) => void;
  onMoveIngredient: (from: number, to: number) => void;
  onRemoveIngredientGroup: (headerIndex: number, itemIndices: readonly number[], keepItems: boolean) => void;
  /** Appends an unnamed ingredient group heading for the user to label. */
  onAddIngredientGroup: () => void;
  onChangeStep: (index: number, value: string) => void;
  onRemoveStep: (index: number) => void;
  onAddStep: () => void;
  /** Appends a step that already has its text — the assistant's path. */
  onAppendStep: (value: string) => void;
  onOpenPhotos: () => void;

  // Refine dock.
  chatHistory: ChatMessage[];
  chatInput: string;
  onChangeChatInput: (value: string) => void;
  chatExpanded: boolean;
  onExpandChat: () => void;
  onCollapseChat: () => void;
  canRegenerate: boolean;
  onRegenerate: () => void;
  onSubmitRefine: (instruction: string) => void;
  /** The refinement awaiting a decision — null when there is nothing to decide. */
  proposal: RefineProposal | null;
  onAcceptProposal: () => void;
  onRejectProposal: () => void;

  // Photos sheet.
  photosOpen: boolean;
  onClosePhotos: () => void;
  /** Called just before the camera or gallery opens: saves the draft and says how to reopen it. */
  onBeforePhotoPick: () => EditorPickTarget;
  onAddMedia: (items: MediaItem[]) => void;
  onRemoveMedia: (index: number) => void;
  onSetCover: (index: number) => void;

  // Exit sheet.
  exitOpen: boolean;
  onSaveDraftAndExit: () => void;
  onDiscardAndExit: () => void;
  onKeepEditing: () => void;

  // Save-error dialog.
  saveError: string | null;
  onConfirmSaveError: () => void;
  onCloseSaveError: () => void;

  // Rejected-save dialog (pre-submit guards + validation failures).
  saveIssue: string | null;
  onCloseSaveIssue: () => void;
}
