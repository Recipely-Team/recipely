import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { ReadableTextInput } from '@presentation/base/widgets/inputs/readable-text-input';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import Ionicons from '@expo/vector-icons/Ionicons';
import { isBlank } from '@core/guards/type-guards';
import { ValueConstants } from '@core/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { useShoppingAddDraft } from '@presentation/app/shopping-list/hooks/use-shopping-add-draft';

/**
 * The manual add field at the top of the list: type "2 kg potatoes", press return or +.
 * It holds its own draft (`useShoppingAddDraft`), so typing re-renders this field only.
 */
export const ShoppingAddField = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const copy = t.shopping;
  const { draft: value, onChangeDraft: onChangeText, onAdd: onSubmit, isAdding } = useShoppingAddDraft();
  const isDisabled = isAdding || isBlank(value);
  return (
    <View style={[styles.field, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
      <ReadableTextInput
        style={[styles.input, { color: colors.text }]}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={copy.addPlaceholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={copy.addPlaceholder}
        returnKeyType="done"
      />
      <Pressable
        onPress={onSubmit}
        disabled={isDisabled}
        hitSlop={spacing.xs}
        accessibilityRole="button"
        accessibilityLabel={copy.add}
        accessibilityState={{ disabled: isDisabled, busy: isAdding }}
        style={({ pressed }) => [
          styles.add,
          { backgroundColor: colors.primary, opacity: isDisabled ? opacities.disabled : pressed ? opacities.pressed : opacities.full },
        ]}
      >
        {isAdding ? <ActivityIndicator color={colors.primaryText} /> : <Ionicons name="add" size={iconSizes.lg} color={colors.primaryText} />}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: controlSizes.searchBar,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
  input: { flex: ValueConstants.one, fontSize: fontSizes.body, paddingVertical: spacing.sm },
  add: {
    width: controlSizes.iconBtn,
    height: controlSizes.iconBtn,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
