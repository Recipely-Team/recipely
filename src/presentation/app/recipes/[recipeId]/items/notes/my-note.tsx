import { useState } from 'react';
import { StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ValueConstants } from '@core/constants';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTranslations } from '@presentation/i18n';
import { useRecipeNote } from '@presentation/app/recipes/[recipeId]/hooks/notes/use-recipe-note';
import { NoteCard } from '@presentation/app/recipes/[recipeId]/items/notes/note-card';
import { NoteSheet } from '@presentation/app/recipes/[recipeId]/sheets/notes/note-sheet';

export interface MyNoteProps {
  recipeId: string;
}

/** The viewer's private note above Ingredients, or the way to add one; nothing for a guest. */
export const MyNote = ({ recipeId }: MyNoteProps): React.JSX.Element | null => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const isSignedIn = useSignedInUserId() !== null;
  const note = useRecipeNote(recipeId);
  const [isEditing, setEditing] = useState(false);
  if (!isSignedIn) return null;

  return (
    <>
      {note === null ? (
        <Pressable
          onPress={() => setEditing(true)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.add, { borderColor: colors.inputBorder, opacity: pressed ? opacities.pressed : opacities.full }]}
        >
          <Ionicons name="lock-closed-outline" size={iconSizes.md} color={colors.primary} />
          <ThemedText variant="body" style={[styles.addLabel, { color: colors.primary }]}>
            {t.recipeNote.add}
          </ThemedText>
        </Pressable>
      ) : (
        <NoteCard text={note} onEdit={() => setEditing(true)} />
      )}
      <NoteSheet visible={isEditing} recipeId={recipeId} note={note} onClose={() => setEditing(false)} />
    </>
  );
};

const styles = StyleSheet.create({
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: controlSizes.buttonSm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
    borderStyle: 'dashed',
  },
  addLabel: { flex: ValueConstants.one, fontWeight: fontWeights.semibold },
});
