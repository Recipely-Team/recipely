import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';
import { SkeletonText, type SkeletonTextProps } from '@presentation/base/widgets/loading/skeleton-text';
import { radii, spacing } from '@presentation/base/theme';
import { ValueConstants } from '@core/constants';

export interface SkeletonRowProps {
  /** The round avatar or icon at the start, by its real size; none when absent. */
  leading?: number;
  /** One entry per text line, in the font the real line uses. */
  lines: readonly SkeletonTextProps[];
  /** The real row's container style — its padding, gap, border and background. */
  style?: StyleProp<ViewStyle>;
}

/**
 * A list row while its list loads: an optional round leading item and a stack
 * of text lines at their real heights. The caller passes the real row's
 * container style, so the placeholder list is the loaded list's size.
 */
export const SkeletonRow = ({ leading, lines, style }: SkeletonRowProps): React.JSX.Element => (
  <View style={[styles.row, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {leading === undefined ? null : <SkeletonLoader width={leading} height={leading} borderRadius={radii.round} />}
    <View style={styles.lines}>
      {lines.map((line, i) => (
        <SkeletonText key={i} {...line} />
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  lines: { flex: ValueConstants.one, gap: spacing.xxs },
});
