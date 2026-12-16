import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontSizes, fontWeights, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';

export interface CookedPhotosRetryProps {
  onRetry: () => void;
}

/** The section when its first page failed: the rest of the recipe is fine, so it says so in one line. */
export const CookedPhotosRetry = ({ onRetry }: CookedPhotosRetryProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <View style={styles.row}>
      <SizedText size={fontSizes.caption} color={colors.textMuted}>
        {t.errors.sectionBody}
      </SizedText>
      <Pressable accessibilityRole="button" onPress={onRetry} style={styles.button}>
        <SizedText size={fontSizes.caption} weight={fontWeights.bold} color={colors.primary}>
          {t.errors.retry}
        </SizedText>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing.md,
  },
  button: {
    minHeight: controlSizes.touchTarget,
    justifyContent: 'center',
  },
});
