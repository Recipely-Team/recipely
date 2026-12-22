import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { collectionSizes, fontSizes, fontWeights, iconSizes, radii, spacing } from '@presentation/base/theme';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTranslations } from '@presentation/i18n';

export interface CollectionEmptyProps {
  onBrowse: () => void;
}

/** A collection with nothing in it: how to fill it, and a way to the recipes. */
export const CollectionEmpty = ({ onBrowse }: CollectionEmptyProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <View style={styles.root}>
      <View style={[styles.badge, { backgroundColor: colors.chipBackground }]}>
        <Ionicons name="bookmark" size={iconSizes.xxxl} color={colors.primary} />
      </View>
      <SizedText size={fontSizes.subtitle} weight={fontWeights.bold} style={styles.center}>
        {t.collections.emptyTitle}
      </SizedText>
      <SizedText size={fontSizes.medium} color={colors.textSubtle} style={[styles.center, styles.body]}>
        {t.collections.emptyBody}
      </SizedText>
      <View style={styles.button}>
        <PrimaryButton label={t.collections.browse} onPress={onBrowse} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.xxxl },
  badge: { width: collectionSizes.emptyBadge, height: collectionSizes.emptyBadge, borderRadius: radii.round, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  body: { maxWidth: collectionSizes.emptyTextMaxWidth },
  button: { alignSelf: 'stretch', maxWidth: collectionSizes.emptyTextMaxWidth, width: '100%', marginTop: spacing.sm },
});
