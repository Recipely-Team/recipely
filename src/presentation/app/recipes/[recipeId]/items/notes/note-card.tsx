import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ValueConstants } from '@core/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTranslations } from '@presentation/i18n';

export interface NoteCardProps {
  text: string;
  /** Absent where the note is only read, as in cook mode. */
  onEdit?: () => void;
}

/** "My note": the viewer's own words, and that nobody else sees them. */
export const NoteCard = ({ text, onEdit }: NoteCardProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}>
      <View style={styles.header}>
        <View style={styles.titles}>
          <ThemedText variant="body" accessibilityRole="header" style={styles.title}>
            {t.recipeNote.title}
          </ThemedText>
          <View style={styles.private}>
            <Ionicons name="lock-closed-outline" size={iconSizes.sm} color={colors.textMuted} />
            <ThemedText variant="caption" muted style={styles.privateText}>
              {t.recipeNote.onlyYou}
            </ThemedText>
          </View>
        </View>
        {onEdit !== undefined ? (
          <Pressable onPress={onEdit} accessibilityRole="button" style={({ pressed }) => [styles.edit, { opacity: pressed ? opacities.pressed : opacities.full }]}>
            <ThemedText variant="body" style={[styles.editLabel, { color: colors.primary }]}>
              {t.recipeNote.edit}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      <ThemedText variant="body">{text}</ThemedText>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.sm, borderRadius: radii.lg, borderWidth: borderWidths.hairline },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: spacing.md },
  titles: { flexShrink: ValueConstants.one },
  title: { fontWeight: fontWeights.bold },
  private: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  privateText: { flexShrink: ValueConstants.one },
  edit: { minHeight: controlSizes.touchTarget, justifyContent: 'center' },
  editLabel: { fontWeight: fontWeights.semibold },
});
