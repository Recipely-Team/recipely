import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { RecipeTipsCard } from '@presentation/base/widgets/tips/recipe-tips-card';
import { visibleRecipeTips } from '@presentation/base/widgets/tips/visible-recipe-tips';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, iconSizes } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

export interface RecipeTipsSectionProps {
  tips: readonly string[];
}

/**
 * The AI's tips in the create preview: the same header row as Ingredients and
 * Steps, one line saying where they come from, then the read-only card.
 *
 * @remarks
 * - **No add button and no inputs** — the tips are written by the AI and a
 *   refinement rewrites them, which is what the note says.
 * - **Nothing at all without a visible tip**, not even the heading.
 */
export const RecipeTipsSection = ({ tips }: RecipeTipsSectionProps): React.JSX.Element | null => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const visible = visibleRecipeTips(tips);

  if (visible.length === ValueConstants.zero) return null;

  return (
    <View>
      <View style={styles.header}>
        <View style={styles.title}>
          <Ionicons name="bulb-outline" size={iconSizes.lg} color={colors.primary} />
          <ThemedText variant="subtitle">{t.recipes.tips}</ThemedText>
        </View>
        <ThemedText variant="caption" muted>{visible.length}</ThemedText>
      </View>
      <ThemedText variant="caption" style={[styles.note, { color: colors.textSubtle }]}>
        {t.createRecipe.tipsNote}
      </ThemedText>
      <RecipeTipsCard tips={visible} />
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  note: {
    marginBottom: spacing.sm,
  },
});
