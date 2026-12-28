import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ValueConstants } from '@core/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { iconSizes, spacing } from '@presentation/base/theme';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';

export interface InfoLineProps {
  text: string;
}

/** One quiet sentence behind an "i": what the diet reading can and cannot do. */
export const InfoLine = ({ text }: InfoLineProps): React.JSX.Element => {
  const colors = useTheme().colors;
  return (
    <View style={styles.row}>
      <Ionicons name="information-circle-outline" size={iconSizes.md} color={colors.textMuted} />
      <ThemedText variant="caption" style={[styles.text, { color: colors.textMuted }]}>
        {text}
      </ThemedText>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  text: { flex: ValueConstants.one },
});
