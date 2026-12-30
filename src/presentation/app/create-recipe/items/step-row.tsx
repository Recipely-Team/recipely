import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { AutoGrowTextInput } from '@presentation/base/widgets/inputs/auto-grow-text-input';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, radii, fontSizes, fontWeights, lineHeightFor, iconSizes, controlSizes, decorSizes, borderWidths, maxFontScales } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { Numbers } from '@shared-kernel/core';
import { useIsGuessed } from '@presentation/app/create-recipe/hooks/use-is-guessed';
import { CheckChip } from '@presentation/app/create-recipe/items/check-chip';

export interface StepRowProps {
  index: number;
  value: string;
  onChange: (value: string) => void;
  onRemove: () => void;
  removeLabel: string;
}

/** Inline-editable, auto-growing instruction step with a numbered badge. */
export const StepRow = ({
  index,
  value,
  onChange,
  onRemove,
  removeLabel,
}: StepRowProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const [isFocused, setFocused] = useState(false);
  const wasGuessed = useIsGuessed(value);
  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: isFocused ? colors.chipBackground : colors.surface,
          borderColor: isFocused ? colors.primary : colors.cardBorder,
        },
      ]}
    >
      <LinearGradient
        colors={[colors.primaryGradientStart, colors.primaryGradientEnd]}
        start={{ x: Numbers.zero, y: Numbers.zero }}
        end={{ x: Numbers.one, y: Numbers.one }}
        style={styles.badge}
      >
        <ThemedText
          maxFontSizeMultiplier={maxFontScales.badge}
          style={[styles.badgeLabel, { color: colors.primaryText }]}
        >
          {index + Numbers.one}
        </ThemedText>
      </LinearGradient>
      <AutoGrowTextInput
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={t.createRecipe.stepPlaceholder}
        placeholderTextColor={colors.textMuted}
        minHeight={controlSizes.iconBtn}
        style={[styles.input, { color: colors.text }]}
      />
      {wasGuessed ? <CheckChip /> : null}
      <Pressable
        onPress={onRemove}
        hitSlop={spacing.sm}
        style={styles.removeBtn}
        accessibilityRole="button"
        accessibilityLabel={removeLabel}
      >
        <Ionicons name="close" size={iconSizes.md} color={colors.textMuted} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.sm2,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
  badge: {
    width: decorSizes.badgeSm,
    height: decorSizes.badgeSm,
    flexShrink: Numbers.zero,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLabel: {
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.bold,
  },
  input: {
    flex: Numbers.one,
    fontSize: fontSizes.medium,
    lineHeight: lineHeightFor(fontSizes.medium),
    paddingVertical: spacing.xs,
  },
  removeBtn: {
    width: controlSizes.iconBtnSm,
    height: controlSizes.iconBtnSm,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
