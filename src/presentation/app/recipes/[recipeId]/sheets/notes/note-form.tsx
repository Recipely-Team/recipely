import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useStore } from 'zustand';
import type { Failure } from '@core/failure';
import { CharConstants } from '@core/constants';
import { RecipeNoteText } from '@domain/recipes/notes/recipe-note-text';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, fontWeights, opacities, radii, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { AutoGrowTextInput } from '@presentation/base/widgets/inputs/auto-grow-text-input';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useTranslations } from '@presentation/i18n';
import { NOTE_COUNT_TOKEN, NOTE_COUNTDOWN_FROM } from '@presentation/app/recipes/[recipeId]/model/note-countdown';

export interface NoteFormProps {
  recipeId: string;
  note: string | null;
  onDone: () => void;
}

/** The note's field, Save, and Delete when there is one. A failure keeps the sheet open with the words in it. */
export const NoteForm = ({ recipeId, note, onDone }: NoteFormProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const { recipeNoteStore } = useStores();
  const save = useStore(recipeNoteStore, (s) => s.save);
  const remove = useStore(recipeNoteStore, (s) => s.remove);
  const [text, setText] = useState(note ?? CharConstants.empty);
  const [isBusy, setBusy] = useState(false);
  const canSave = RecipeNoteText.create(text).ok && text.trim() !== note;
  const left = RecipeNoteText.maxLength - text.length;

  const run = async (change: Promise<Failure | null>): Promise<void> => {
    setBusy(true);
    const failure = await change;
    setBusy(false);
    if (failure === null) onDone();
    else showErrorToast(failure);
  };

  return (
    <View style={styles.form}>
      <ThemedText variant="caption" muted>
        {t.recipeNote.onlyYou}
      </ThemedText>
      <AutoGrowTextInput
        value={text}
        onChangeText={setText}
        accessibilityLabel={t.recipeNote.title}
        placeholder={t.recipeNote.placeholder}
        placeholderTextColor={colors.textMuted}
        maxLength={RecipeNoteText.maxLength}
        minHeight={controlSizes.messageField}
        style={[styles.input, { color: colors.text, backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}
      />
      {left <= NOTE_COUNTDOWN_FROM ? (
        <ThemedText variant="caption" muted accessibilityLiveRegion="polite" style={styles.left}>
          {t.recipeNote.left.replace(NOTE_COUNT_TOKEN, String(left))}
        </ThemedText>
      ) : null}
      <PrimaryButton label={t.recipeNote.save} onPress={() => void run(save(recipeId, text))} loading={isBusy} disabled={!canSave} />
      {note !== null ? (
        <Pressable
          onPress={() => void run(remove(recipeId))}
          disabled={isBusy}
          accessibilityRole="button"
          style={({ pressed }) => [styles.delete, { opacity: pressed ? opacities.pressed : opacities.full }]}
        >
          <ThemedText variant="body" style={[styles.deleteLabel, { color: colors.danger }]}>
            {t.recipeNote.delete}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  input: { padding: spacing.md, fontSize: fontSizes.body, borderRadius: radii.lg, borderWidth: borderWidths.hairline, textAlignVertical: 'top' },
  left: { textAlign: 'right' },
  delete: { minHeight: controlSizes.touchTarget, alignItems: 'center', justifyContent: 'center' },
  deleteLabel: { fontWeight: fontWeights.semibold },
});
