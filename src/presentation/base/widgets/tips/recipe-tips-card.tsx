import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { useTextLineHeight } from '@presentation/base/theme/tokens/typography/use-text-line-height';
import { spacing, radii, fontSizes, lineHeights, iconSizes, borderWidths } from '@presentation/base/theme';
import { visibleRecipeTips } from '@presentation/base/widgets/tips/visible-recipe-tips';
import { Numbers } from '@shared-kernel/core';

export interface RecipeTipsCardProps {
  tips: readonly string[];
}

/**
 * The AI's practical tips as one quiet card: a bulb beside each line, hairline
 * dividers between rows.
 *
 * @remarks
 * - **Renders nothing without a visible tip.** The recipe page and the create
 *   preview both place it unconditionally; a recipe without tips shows no
 *   heading, no card and no empty state.
 * - **Every box grows with the text.** The bulb slot and the text share one
 *   line box from `useTextLineHeight`, so the bulb stays centred on the first
 *   line at any system font size; nothing is truncated.
 * - **Read-only, a list for screen readers.** The bulb is decoration and is hidden from them.
 * - **A row says `role`, not `accessibilityRole`.** Android has no `listitem` accessibilityRole
 *   and answers an unknown one by taking the whole app screen down (`check:structure` rule BK).
 */
export const RecipeTipsCard = ({ tips }: RecipeTipsCardProps): React.JSX.Element | null => {
  const colors = useTheme().colors;
  const lineHeight = useTextLineHeight(fontSizes.body, lineHeights.relaxed);
  const visible = visibleRecipeTips(tips);

  if (visible.length === Numbers.zero) return null;

  return (
    <View
      accessibilityRole="list"
      style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}
    >
      {visible.map((tip, i) => (
        <View
          key={i}
          role="listitem"
          style={[
            styles.row,
            i > Numbers.zero ? { borderTopWidth: borderWidths.hairline, borderTopColor: colors.border } : null,
          ]}
        >
          <View
            style={[styles.bulbSlot, { minHeight: lineHeight }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Ionicons name="bulb-outline" size={iconSizes.lg} color={colors.primary} />
          </View>
          <ThemedText variant="body" style={[styles.text, { lineHeight, color: colors.text }]}>
            {tip}
          </ThemedText>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: borderWidths.hairline,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  bulbSlot: {
    width: iconSizes.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: Numbers.one,
  },
});
