import { BottomSheet } from '@presentation/base/widgets/sheets/bottom-sheet';
import { useTranslations } from '@presentation/i18n';
import { NoteForm } from '@presentation/app/recipes/[recipeId]/sheets/notes/note-form';

export interface NoteSheetProps {
  visible: boolean;
  recipeId: string;
  /** The note as it stands; `null` when there is none yet. */
  note: string | null;
  onClose: () => void;
}

/** Writes, changes or deletes the private note: a bottom sheet on a phone, a centred dialog on a wide screen. */
export const NoteSheet = ({ visible, recipeId, note, onClose }: NoteSheetProps): React.JSX.Element => {
  const t = useTranslations();
  return (
    <BottomSheet visible={visible} title={t.recipeNote.title} onClose={onClose} showCloseButton>
      {visible ? <NoteForm recipeId={recipeId} note={note} onDone={onClose} /> : null}
    </BottomSheet>
  );
};
