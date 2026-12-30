import { StyleSheet, View } from 'react-native';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { avatarSizes, spacing } from '@presentation/base/theme';

/**
 * What sits between two Activity rows.
 *
 * @remarks
 * - **Phone:** a hairline, indented past the icon.
 * - **Wide window:** a gap, because each row is its own card there (the prototype's Activity page).
 * - **Module-level component** so the list's separator keeps its identity; an inline one remounts every render.
 */
export const NotifSeparator = (): React.JSX.Element => {
  const colors = useTheme().colors;
  const { isExpanded } = useLayout();
  if (isExpanded) return <View style={styles.cardGap} />;
  return <View style={[styles.hairline, { backgroundColor: colors.cardBorder }]} />;
};

const styles = StyleSheet.create({
  hairline: { height: StyleSheet.hairlineWidth, marginStart: spacing.lg + avatarSizes.md + spacing.md },
  cardGap: { height: spacing.sm },
});
