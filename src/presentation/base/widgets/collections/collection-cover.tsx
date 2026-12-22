import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ValueConstants } from '@core/constants';
import { CollectionLimits } from '@domain/collections/collection-limits';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, spacing } from '@presentation/base/theme';
import { RecipeImage } from '@presentation/base/widgets/media/recipe-image';

export interface CollectionCoverProps {
  covers: readonly string[];
  /** Size and corner radius of the square. */
  style: StyleProp<ViewStyle>;
  iconSize: number;
}

/**
 * A collection's cover: one photo fills it, two sit side by side, three or four make a 2×2 grid.
 * With none, a bookmark on the skeleton colour.
 */
export const CollectionCover = ({ covers, style, iconSize }: CollectionCoverProps): React.JSX.Element => {
  const colors = useTheme().colors;
  const shown = covers.slice(ValueConstants.zero, CollectionLimits.coversMax);
  const frame = [styles.frame, { backgroundColor: colors.skeleton, borderColor: colors.cardBorder }, style];
  if (shown.length === ValueConstants.zero) {
    return (
      <View style={[frame, styles.center]}>
        <Ionicons name="bookmark-outline" size={iconSize} color={colors.textMuted} />
      </View>
    );
  }
  const photo = (uri: string | undefined, key: string): React.JSX.Element => (
    <View key={key} style={[styles.cell, { backgroundColor: colors.skeleton }]}>
      {uri === undefined ? null : <RecipeImage uri={uri} style={styles.image} accessibilityLabel={null} placeholderCompact />}
    </View>
  );
  if (shown.length <= ValueConstants.two) {
    return <View style={[frame, styles.row]}>{shown.map((uri, i) => photo(uri, String(i)))}</View>;
  }
  return (
    <View style={[frame, styles.grid]}>
      <View style={styles.row}>{[ValueConstants.zero, ValueConstants.one].map((i) => photo(shown[i], String(i)))}</View>
      <View style={styles.row}>{[ValueConstants.two, ValueConstants.three].map((i) => photo(shown[i], String(i)))}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', borderWidth: borderWidths.hairline, aspectRatio: ValueConstants.one },
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flex: ValueConstants.one, flexDirection: 'row', gap: spacing.xxs },
  grid: { gap: spacing.xxs },
  cell: { flex: ValueConstants.one },
  image: { width: '100%', height: '100%' },
});
