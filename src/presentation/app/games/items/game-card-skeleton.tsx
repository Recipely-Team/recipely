import { StyleSheet, View } from 'react-native';
import { ValueConstants } from '@core/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, fontWeights, radii, spacing } from '@presentation/base/theme';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';
import { SkeletonText } from '@presentation/base/widgets/loading/skeleton-text';
import { GamesMetrics as M } from '@presentation/app/games/model/games-metrics';

/**
 * A `GameCard` while the catalogue loads: the cover in its real ratio, the kind,
 * name and blurb lines at their real heights, and the Play button's shape — so
 * the list does not jump when the games arrive. Keep it in step with `game-card.tsx`.
 */
export const GameCardSkeleton = (): React.JSX.Element => {
  const colors = useTheme().colors;
  return (
    <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}>
      <View style={styles.art}>
        <SkeletonLoader width="100%" height="100%" borderRadius={ValueConstants.zero} />
      </View>
      <View style={styles.body}>
        <SkeletonText size={fontSizes.small} weight={fontWeights.bold} width="30%" />
        <SkeletonText size={fontSizes.heading} weight={fontWeights.bold} width="65%" />
        <SkeletonText size={fontSizes.small} width="90%" />
        <View style={styles.play}>
          <SkeletonLoader width="100%" height="100%" borderRadius={radii.round} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { flex: ValueConstants.one, borderRadius: radii.xl, borderWidth: borderWidths.hairline, overflow: 'hidden' },
  art: { width: '100%', aspectRatio: M.artAspect },
  body: { padding: spacing.lg, gap: spacing.xs },
  play: { width: '40%', minHeight: controlSizes.button, marginTop: spacing.sm },
});
