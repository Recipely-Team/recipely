import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { fontSizes, fontWeights, iconSizes, lineHeights, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';

/** Nobody is blocked. */
export const BlockedPeopleEmpty = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <View style={styles.box}>
      <Ionicons name="person-remove-outline" size={iconSizes.xxl} color={colors.textMuted} />
      <SizedText size={fontSizes.body} weight={fontWeights.bold} style={styles.text}>
        {t.blocks.empty}
      </SizedText>
      <SizedText size={fontSizes.small} ratio={lineHeights.normal} color={colors.textMuted} style={styles.text}>
        {t.blocks.emptyBody}
      </SizedText>
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  text: { textAlign: 'center' },
});
