import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ValueConstants } from '@core/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, collectionSizes, fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';

export interface SaveToRowProps {
  name: string;
  detail: string;
  leading: ReactNode;
  /** Left out for an action row (New collection): a button, with no tick. */
  isChecked?: boolean;
  /** Locked rows (Saved) and rows whose tick is on its way. */
  disabled?: boolean;
  onPress?: () => void;
}

/** One Save to row. The whole row is the checkbox (min height 60), the round tick at its end. */
export const SaveToRow = ({ name, detail, leading, isChecked, disabled = false, onPress }: SaveToRowProps): React.JSX.Element => {
  const colors = useTheme().colors;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={isChecked === undefined ? 'button' : 'checkbox'}
      accessibilityLabel={`${name}, ${detail}`}
      accessibilityState={isChecked === undefined ? { disabled } : { checked: isChecked, disabled }}
      style={({ pressed }) => [styles.row, { opacity: pressed ? opacities.pressedSubtle : opacities.full }]}
    >
      {leading}
      <View style={styles.text}>
        <SizedText size={fontSizes.body} weight={fontWeights.semibold} numberOfLines={ValueConstants.one}>
          {name}
        </SizedText>
        <SizedText size={fontSizes.caption} color={colors.textSubtle} numberOfLines={ValueConstants.one}>
          {detail}
        </SizedText>
      </View>
      {isChecked === undefined ? null : (
        <View
          style={[
            styles.check,
            isChecked ? { backgroundColor: colors.primary, borderColor: colors.primary } : { borderColor: colors.border },
          ]}
        >
          {isChecked ? <Ionicons name="checkmark" size={iconSizes.md} color={colors.primaryText} /> : null}
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: collectionSizes.rowMinHeight, paddingVertical: spacing.xs2 },
  text: { flex: ValueConstants.one, minWidth: ValueConstants.zero },
  check: {
    width: collectionSizes.check,
    height: collectionSizes.check,
    borderRadius: radii.round,
    borderWidth: borderWidths.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
