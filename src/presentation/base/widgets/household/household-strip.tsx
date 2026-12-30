import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DirectionalIcon } from '@presentation/base/widgets/direction/directional-icon';
import { useRouter } from 'expo-router';
import { useStore } from 'zustand';
import { ValueConstants } from '@core/constants';
import { StoreStatus } from '@application/store/store-status';
import { householdOf } from '@application/households/household-of';
import { SharedThing, type SharedThingType } from '@application/households/shared-thing';
import { RoutePaths } from '@presentation/base/constants/route-paths';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';
import { useFollowHousehold } from '@presentation/base/hooks/household/use-follow-household';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { HouseholdCopyToken } from '@presentation/base/utils/household/household-copy-token';
import { nameList } from '@presentation/base/utils/household/name-list';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { AvatarStack } from '@presentation/base/widgets/household/avatar-stack';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useTranslations } from '@presentation/i18n';

export interface HouseholdStripProps {
  /** What it stands on top of. */
  of: SharedThingType;
}

/**
 * "Shared with Ada and Ben", on the shopping list and on the plan; opens the household page.
 *
 * @remarks
 * - **It also keeps the screen it stands on fresh** while others can change it.
 * - **Alone, only the shopping list offers to share**; nothing shows until the household is known.
 */
export const HouseholdStrip = ({ of }: HouseholdStripProps): React.JSX.Element | null => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const router = useRouter();
  const { householdStore } = useStores();
  const userId = useSignedInUserId();
  const state = useStore(householdStore, (s) => s.state);
  useFollowHousehold(of);

  const others = householdOf(state)?.others(userId) ?? [];
  const isShared = others.length > ValueConstants.zero;
  if (state.status !== StoreStatus.Loaded || (!isShared && of === SharedThing.Plan)) return null;

  const names = nameList(t, others.map((person) => person.displayName));
  return (
    <Pressable
      onPress={() => router.push(RoutePaths.household)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.strip, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder, opacity: pressed ? opacities.pressed : opacities.full }]}
    >
      {isShared ? <AvatarStack people={others} ringColor={colors.cardBackground} /> : <Ionicons name="people-outline" size={iconSizes.xl} color={colors.primary} />}
      <View style={styles.text}>
        <SizedText size={fontSizes.body} weight={fontWeights.semibold} color={isShared ? colors.text : colors.primary}>
          {isShared ? t.household.shared.replace(HouseholdCopyToken.names, () => names) : t.household.invitePrompt}
        </SizedText>
        {of === SharedThing.Plan ? (
          <SizedText size={fontSizes.caption} color={colors.textMuted}>
            {t.household.each}
          </SizedText>
        ) : null}
      </View>
      <DirectionalIcon name="chevron-forward" size={iconSizes.lg} color={colors.textMuted} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  strip: {
    minHeight: controlSizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs2,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
  text: { flex: ValueConstants.one, minWidth: ValueConstants.zero },
});
