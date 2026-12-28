import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ValueConstants } from '@core/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { fontSizes, iconSizes, spacing } from '@presentation/base/theme';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTranslations } from '@presentation/i18n';

/** What a household never sees. */
export const HouseholdPrivateLine = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <View style={styles.row}>
      <Ionicons name="lock-closed-outline" size={iconSizes.md} color={colors.textMuted} />
      <SizedText size={fontSizes.caption} color={colors.textMuted} style={styles.text}>
        {t.household.private}
      </SizedText>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  text: { flex: ValueConstants.one },
});
