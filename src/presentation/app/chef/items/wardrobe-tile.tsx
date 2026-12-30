import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CharConstants, ValueConstants } from '@core/constants';
import type { ChefLook } from '@domain/chef/chef-look';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { ChefAvatar } from '@presentation/base/widgets/chef/chef-avatar';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, fontSizes, fontWeights, iconSizes, radii, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';

export interface WardrobeTileProps {
  /** The look with this tile's item put on, so the tile shows the chef wearing it. */
  look: ChefLook;
  name: string;
  isFree: boolean;
  /** The account has premium: a premium item is open, so it shows no lock. */
  isUnlocked: boolean;
  isWorn: boolean;
  chefSize: number;
  artHeight: number;
  onPress: () => void;
}

/**
 * One wardrobe item: the chef wearing it (still), its name, a Free or Premium
 * badge, and "Equipped" when it is the one worn.
 *
 * @remarks
 * - **The lock is for free accounts only.** A premium item shows a lock and the
 *   "opens Premium" hint until the account has premium; then a sparkle instead.
 */
export const WardrobeTile = ({ look, name, isFree, isUnlocked, isWorn, chefSize, artHeight, onPress }: WardrobeTileProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const badge = isFree ? t.chef.free : t.chef.premium;
  const isLocked = !isFree && !isUnlocked;
  const label = t.chef.tileA11y.replace('{name}', name).replace('{badge}', badge) + (isWorn ? `, ${t.chef.equipped}` : CharConstants.empty);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: isWorn }}
      accessibilityLabel={label}
      {...(isLocked ? { accessibilityHint: t.chef.lockHint } : {})}
      style={[styles.tile, { backgroundColor: colors.cardBackground, borderColor: isWorn ? colors.primary : colors.cardBorder }]}
    >
      <View style={[styles.art, { minHeight: artHeight, backgroundColor: colors.primaryLight }]}>
        <ChefAvatar size={chefSize} look={look} isAnimated={false} />
      </View>
      <SizedText size={fontSizes.small} weight={fontWeights.bold}>
        {name}
      </SizedText>
      <View style={styles.badges}>
        <View style={[styles.badge, { backgroundColor: isFree ? colors.chipBackground : colors.primary }]}>
          {isFree ? null : <Ionicons name={isLocked ? 'lock-closed' : 'sparkles'} size={iconSizes.xs} color={colors.primaryText} />}
          <SizedText size={fontSizes.small} weight={fontWeights.bold} color={isFree ? colors.chipText : colors.primaryText}>
            {badge}
          </SizedText>
        </View>
        {isWorn ? (
          <SizedText size={fontSizes.small} weight={fontWeights.bold} color={colors.primary} style={styles.equipped}>
            {t.chef.equipped}
          </SizedText>
        ) : null}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  tile: { flex: ValueConstants.one, minWidth: ValueConstants.zero, padding: spacing.sm, gap: spacing.xs, borderRadius: radii.xl, borderWidth: borderWidths.thick },
  art: { alignItems: 'center', justifyContent: 'center', borderRadius: radii.lg, overflow: 'hidden' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xxs },
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: radii.round },
  equipped: { marginStart: 'auto' },
});
