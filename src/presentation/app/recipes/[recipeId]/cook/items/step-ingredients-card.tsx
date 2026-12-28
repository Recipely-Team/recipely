import { StyleSheet, View } from 'react-native';
import { CharConstants, ValueConstants } from '@core/constants';
import { IngredientLine } from '@domain/recipes/ingredients/ingredient-line';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, fontSizes, fontWeights, radii, spacing } from '@presentation/base/theme';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTranslations } from '@presentation/i18n';

export interface StepIngredientsCardProps {
  /** The lines this step adds, at the servings and units on screen. */
  lines: readonly string[];
}

/** "For this step": what the step on screen adds, with amounts. Read-only; ticking off stays on the recipe page. */
export const StepIngredientsCard = ({ lines }: StepIngredientsCardProps): React.JSX.Element | null => {
  const t = useTranslations();
  const colors = useTheme().colors;
  if (lines.length === ValueConstants.zero) return null;
  const label = `${t.cookMode.stepUses}${CharConstants.colonSpace}${lines.join(CharConstants.commaSpace)}`;
  return (
    <View accessible accessibilityLabel={label} style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}>
      <ThemedText variant="caption" style={[styles.title, { color: colors.textMuted }]}>
        {t.cookMode.stepUses}
      </ThemedText>
      {lines.map((raw, index) => {
        const { qty, name } = IngredientLine.of(raw).split();
        return (
          <View key={`${String(index)}${raw}`} style={styles.row}>
            {qty.length > ValueConstants.zero ? (
              <View style={[styles.amount, { backgroundColor: colors.chipBackground }]}>
                <ThemedText variant="caption" style={[styles.amountText, { color: colors.chipText }]}>
                  {qty}
                </ThemedText>
              </View>
            ) : null}
            <ThemedText variant="body" style={[styles.name, { color: colors.text }]}>
              {name.length > ValueConstants.zero ? name : raw}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
  title: { fontWeight: fontWeights.semibold },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing.sm,
    rowGap: spacing.xxs,
  },
  amount: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radii.sm,
  },
  amountText: { fontSize: fontSizes.small, fontWeight: fontWeights.bold },
  name: { flexShrink: ValueConstants.one },
});
