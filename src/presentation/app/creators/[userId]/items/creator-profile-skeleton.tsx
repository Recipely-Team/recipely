import { StyleSheet, View } from 'react-native';
import { ValueConstants } from '@core/constants';
import { aspectRatios, controlSizes, fontSizes, fontWeights, radii, spacing } from '@presentation/base/theme';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';
import { SkeletonText } from '@presentation/base/widgets/loading/skeleton-text';
import { CreatorProfileMetrics } from '@presentation/app/creators/[userId]/model/creator-profile-metrics';
import { useTranslations } from '@presentation/i18n';

export interface CreatorProfileSkeletonProps {
  isExpanded: boolean;
  columns: number;
}

/** Rows of recipe tiles under the header while the profile loads. */
const TILE_ROWS = 2;

/**
 * A creator's page while it loads: the ringed avatar at its real size, the
 * name line, the Follow button and the recipe grid's square tiles in its real
 * columns and gaps. A bio or badges may still arrive and add height below the
 * name; everything the page always has is already in place.
 */
export const CreatorProfileSkeleton = ({ isExpanded, columns }: CreatorProfileSkeletonProps): React.JSX.Element => {
  const t = useTranslations();
  const avatar = isExpanded ? CreatorProfileMetrics.avatarExpanded : CreatorProfileMetrics.avatar;
  const gap = isExpanded ? CreatorProfileMetrics.gapExpanded : CreatorProfileMetrics.columnGap;
  const rowGap = isExpanded ? CreatorProfileMetrics.gapExpanded : CreatorProfileMetrics.rowGap;
  return (
    <View style={styles.root} accessibilityLabel={t.common.loading} accessibilityState={{ busy: true }}>
      <View style={styles.hero}>
        <SkeletonLoader width={avatar} height={avatar} borderRadius={radii.round} />
        <SkeletonText size={isExpanded ? fontSizes.largeTitle : fontSizes.title} weight={fontWeights.heavy} width="55%" style={styles.name} />
      </View>
      <View style={[styles.column, styles.capped]}>
        <View style={styles.follow}>
          <SkeletonLoader width="100%" height="100%" borderRadius={radii.round} />
        </View>
      </View>
      <View style={[styles.grid, { rowGap }]}>
        {Array.from({ length: TILE_ROWS }, (_, r) => (
          <View key={r} style={[styles.row, { gap }]}>
            {Array.from({ length: columns }, (__, c) => (
              <View key={c} style={styles.tile}>
                <SkeletonLoader width="100%" height="100%" borderRadius={radii.xl} />
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { paddingBottom: spacing.xxl },
  hero: { alignItems: 'center', paddingTop: spacing.xs, paddingHorizontal: spacing.xl },
  name: { marginTop: spacing.md, width: '100%', alignItems: 'center' },
  column: { width: '100%', marginTop: spacing.lg, paddingHorizontal: CreatorProfileMetrics.gutter },
  capped: { maxWidth: CreatorProfileMetrics.summaryMaxWidth, alignSelf: 'center' },
  follow: { minHeight: controlSizes.buttonSm, marginTop: spacing.md },
  grid: { paddingTop: spacing.xl },
  row: { flexDirection: 'row', paddingHorizontal: CreatorProfileMetrics.gutter },
  tile: { flex: ValueConstants.one, aspectRatio: aspectRatios.square },
});
