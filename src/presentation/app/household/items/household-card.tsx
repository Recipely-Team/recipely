import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, radii, spacing } from '@presentation/base/theme';

export interface HouseholdCardProps {
  children: ReactNode;
  /** Rows that bring their own padding. */
  isFlush?: boolean;
  isAlert?: boolean;
}

/** The outlined box the household page is made of. */
export const HouseholdCard = ({ children, isFlush = false, isAlert = false }: HouseholdCardProps): React.JSX.Element => {
  const colors = useTheme().colors;
  return (
    <View
      accessibilityRole={isAlert ? 'alert' : undefined}
      accessibilityLiveRegion={isAlert ? 'polite' : 'none'}
      style={[styles.card, isFlush ? null : styles.padded, { backgroundColor: colors.cardBackground, borderColor: isAlert ? colors.danger : colors.cardBorder }]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: radii.lg, borderWidth: borderWidths.hairline },
  padded: { padding: spacing.md, gap: spacing.md },
});
