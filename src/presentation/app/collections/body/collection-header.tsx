import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CharConstants, ValueConstants } from '@core/constants';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontSizes, fontWeights, iconSizes, spacing } from '@presentation/base/theme';
import { RoundIconButton } from '@presentation/base/widgets/buttons/round-icon-button';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { pluralCount, useTranslations } from '@presentation/i18n';

export interface CollectionHeaderProps {
  collection: CollectionEntity | null;
  onBack: () => void;
  onMore: () => void;
}

/**
 * The collection's name and count. On a phone a round Back and More sit above it;
 * with the top header (web shell, wide windows) there is no Back, and More sits beside the name.
 */
export const CollectionHeader = ({ collection, onBack, onMore }: CollectionHeaderProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const insets = useSafeAreaInsets();
  const { hasTopNavigation } = useLayout();
  const more =
    collection === null ? null : (
      <RoundIconButton icon="ellipsis-horizontal" accessibilityLabel={t.collections.more} onPress={onMore} size={controlSizes.touchTarget} iconSize={iconSizes.xl} />
    );
  const titleBlock = (
    <View style={styles.titleBlock}>
      <SizedText size={hasTopNavigation ? fontSizes.title : fontSizes.display} weight={fontWeights.heavy} accessibilityRole="header">
        {collection?.name ?? CharConstants.empty}
      </SizedText>
      {collection === null ? null : (
        <SizedText size={fontSizes.medium} color={colors.textSubtle}>
          {pluralCount(t.recipes.resultsCount, collection.recipeCount)}
        </SizedText>
      )}
    </View>
  );

  if (hasTopNavigation) {
    return (
      <View style={[styles.webRow, styles.pad]}>
        {titleBlock}
        {more}
      </View>
    );
  }
  return (
    <View style={[styles.pad, { paddingTop: insets.top + spacing.md }]}>
      <View style={styles.bar}>
        <RoundIconButton icon="chevron-back" accessibilityLabel={t.collections.back} onPress={onBack} size={controlSizes.touchTarget} iconSize={iconSizes.xl} />
        {more}
      </View>
      {titleBlock}
    </View>
  );
};

const styles = StyleSheet.create({
  pad: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: spacing.md },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  webRow: { flexDirection: 'row', alignItems: 'center', paddingTop: spacing.lg },
  titleBlock: { flex: ValueConstants.one, gap: spacing.xxs },
});
