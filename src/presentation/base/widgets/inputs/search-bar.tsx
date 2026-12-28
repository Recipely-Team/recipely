import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { focusRing } from '@presentation/base/theme/tokens/effects/focus-ring';
import { ReadableTextInput } from '@presentation/base/widgets/inputs/readable-text-input';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, radii, fontSizes, iconSizes, controlSizes, BrandColors } from '@presentation/base/theme';
import { CharConstants, ValueConstants } from '@core/constants';
import { useTranslations } from '@presentation/i18n';

/** The longest search the backend accepts. */
const SEARCH_MAX_CHARS = 200;

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}

/** Rounded search input with a leading icon and a clear button that appears when text is present; focused, the whole pill is ringed. */
export const SearchBar = ({ value, onChangeText, placeholder }: SearchBarProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const [isFocused, setFocused] = useState(false);

  return (
    <View style={[styles.container, { backgroundColor: colors.inputBackground, borderColor: isFocused ? colors.primary : BrandColors.transparent }]}>
      <Ionicons name="search" size={iconSizes.lg} color={colors.textMuted} style={styles.icon} />
      <ReadableTextInput
        style={[styles.input, { color: colors.text }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={SEARCH_MAX_CHARS}
      />
      {value.length > ValueConstants.zero ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.common.clear}
          onPress={() => onChangeText(CharConstants.empty)}
          hitSlop={spacing.sm}
        >
          <Ionicons name="close-circle" size={iconSizes.lg} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    minHeight: controlSizes.searchBar,
    borderRadius: radii.round,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    borderWidth: focusRing.width,
  },
  icon: {
    marginRight: spacing.sm,
  },
  // The ring is the pill's; `outlineStyle` is web-only, so RN's TextStyle has no such key.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
  input: {
    flex: ValueConstants.one,
    fontSize: fontSizes.body,
    backgroundColor: BrandColors.transparent,
    outlineStyle: 'none',
  } as object,
});
