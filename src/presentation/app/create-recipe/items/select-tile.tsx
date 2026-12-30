import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { DirectionalIcon } from '@presentation/base/widgets/direction/directional-icon';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { upperCase } from '@presentation/i18n/upper-case';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, radii, fontSizes, fontWeights, letterSpacings, iconSizes, borderWidths } from '@presentation/base/theme';
import { FieldErrorText } from '@presentation/app/create-recipe/items/field-error-text';
import { ValueConstants } from '@core/constants';

export interface SelectTileProps {
  label: string;
  emoji: string;
  value: string | null;
  placeholder: string;
  onPress: () => void;
  /** Backend validation message for this field, if any — renders a red border + inline warning. */
  error?: string | undefined;
}

/**
 * A tappable surface card showing a small uppercase label, the selected
 * emoji + value (or a muted placeholder when unset), and a chevron hint that
 * opens a picker sheet. Two tiles typically sit side-by-side in a row.
 */
export const SelectTile = ({
  label,
  emoji,
  value,
  placeholder,
  onPress,
  error,
}: SelectTileProps): React.JSX.Element => {
  const colors = useTheme().colors;
  const hasValue = value !== null;
  const hasError = error !== undefined;
  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ?? placeholder}`}
        style={[styles.tile, { backgroundColor: colors.surface, borderColor: hasError ? colors.danger : colors.cardBorder }]}
      >
        <ThemedText variant="caption" style={[styles.label, { color: colors.textMuted }]}>
          {upperCase(label)}
        </ThemedText>
        <View style={styles.valueRow}>
          <ThemedText style={styles.emoji}>{emoji}</ThemedText>
          <ThemedText
            variant="body"
            numberOfLines={ValueConstants.one}
            style={[styles.value, { color: hasValue ? colors.text : colors.textMuted }]}
          >
            {value ?? placeholder}
          </ThemedText>
          <DirectionalIcon name="chevron-forward" size={iconSizes.md} color={colors.textMuted} style={styles.chevron} />
        </View>
      </Pressable>
      {hasError ? <FieldErrorText message={error} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: ValueConstants.one,
  },
  tile: {
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm2,
    gap: spacing.xs,
  },
  label: {
    fontSize: fontSizes.small,
    fontWeight: fontWeights.bold,
    letterSpacing: letterSpacings.wide,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs2,
  },
  emoji: {
    fontSize: fontSizes.subtitle,
  },
  value: {
    flex: ValueConstants.one,
    fontWeight: fontWeights.bold,
  },
  chevron: {
    transform: [{ rotate: '90deg' }],
  },
});
