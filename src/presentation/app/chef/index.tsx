import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DirectionalIcon } from '@presentation/base/widgets/direction/directional-icon';
import { ValueConstants } from '@core/constants';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontSizes, fontWeights, iconSizes, radii, spacing } from '@presentation/base/theme';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { ResponsiveContainer } from '@presentation/base/widgets/layout/responsive-container';
import { useAssistantScrollable } from '@presentation/base/hooks/assistant/actions/use-assistant-scrollable';
import { useTranslations } from '@presentation/i18n';
import { WardrobeMetrics as M } from '@presentation/app/chef/model/wardrobe-metrics';
import { useChefWardrobe } from '@presentation/app/chef/hooks/use-chef-wardrobe';
import { WardrobePreview } from '@presentation/app/chef/body/wardrobe-preview';
import { WardrobeSlotTabs } from '@presentation/app/chef/body/wardrobe-slot-tabs';
import { WardrobeTile } from '@presentation/app/chef/items/wardrobe-tile';

/**
 * Customise your chef — the wardrobe (Board · Chef, ChefWardrobeScreen).
 *
 * @remarks
 * - **Composition only.** The flow is `useChefWardrobe`; the chef is `ChefAvatar`.
 * - **Phone:** preview on top, slot tabs, a 3-column grid (2 at large text).
 *   **Wide:** the preview stays in a left column beside a 4-column grid.
 * - **Tiles hold still**; only the preview breathes, so a full grid of chefs
 *   costs nothing per frame.
 */
export const ChefWardrobeScreen = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isExpanded } = useLayout();
  const { fontScale } = useWindowDimensions();
  const scrollable = useAssistantScrollable();
  const wardrobe = useChefWardrobe();
  const isLargeText = fontScale > M.largeTextScale;
  const columns = isExpanded ? (isLargeText ? M.columnsWideLargeText : M.columnsWide) : isLargeText ? M.columnsPhoneLargeText : M.columnsPhone;
  const rows: (typeof wardrobe.items)[] = [];
  for (let i = ValueConstants.zero; i < wardrobe.items.length; i += columns) rows.push(wardrobe.items.slice(i, i + columns));
  const close = (): void => (router.canGoBack() ? router.back() : undefined);
  const previewSize = isExpanded ? M.previewWide : isLargeText ? M.previewLargeText : M.previewPhone;

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ResponsiveContainer route="chef" gutter={false} fill>
      <View style={styles.header}>
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t.chef.back} style={[styles.back, { backgroundColor: colors.chipBackground }]}>
          <DirectionalIcon name="chevron-back" size={iconSizes.md} color={colors.text} />
        </Pressable>
        <ThemedText variant="headline" accessibilityRole="header">
          {t.chef.title}
        </ThemedText>
      </View>
      <ScrollView {...scrollable} contentContainerStyle={[styles.body, isExpanded && styles.bodyWide]}>
        <View style={isExpanded ? styles.previewWide : undefined}>
          <WardrobePreview look={wardrobe.look} size={previewSize} />
        </View>
        <View style={styles.choices}>
          <SizedText size={fontSizes.small} color={colors.textSubtle}>
            {t.chef.subtitle}
          </SizedText>
          <WardrobeSlotTabs slot={wardrobe.slot} onSelect={wardrobe.selectSlot} />
          <View accessibilityRole="radiogroup" style={styles.grid}>
            {rows.map((row, r) => (
              <View key={r} style={styles.row}>
                {row.map((item) => (
                  <WardrobeTile
                    key={item.id}
                    look={{ ...wardrobe.look, [wardrobe.slot]: item.id }}
                    name={t.chef.items[item.id as keyof typeof t.chef.items]}
                    isFree={item.isFree}
                    isUnlocked={wardrobe.isPremium}
                    isWorn={wardrobe.look[wardrobe.slot] === item.id}
                    chefSize={isExpanded ? M.tileChefWide : M.tileChefPhone}
                    artHeight={isExpanded ? M.tileArtWide : M.tileArtPhone}
                    onPress={() => wardrobe.selectItem(item.id)}
                  />
                ))}
                {Array.from({ length: columns - row.length }, (_, k) => (
                  <View key={`gap${k}`} style={styles.gap} />
                ))}
              </View>
            ))}
          </View>
          {wardrobe.hasSaveFailed ? (
            <SizedText size={fontSizes.small} color={colors.danger} accessibilityLiveRegion="polite">
              {t.chef.saveFailed}
            </SizedText>
          ) : null}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <Pressable onPress={close} accessibilityRole="button" style={[styles.done, { backgroundColor: colors.primary }]}>
          <SizedText size={fontSizes.medium} weight={fontWeights.bold} color={colors.primaryText}>
            {t.chef.done}
          </SizedText>
        </Pressable>
      </View>
      </ResponsiveContainer>
    </View>
  );
};

export default ChefWardrobeScreen;

const styles = StyleSheet.create({
  root: { flex: ValueConstants.one },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  back: { width: controlSizes.iconBtn, height: controlSizes.iconBtn, borderRadius: radii.round, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.lg },
  bodyWide: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xxl },
  previewWide: { width: M.previewPanelWide },
  choices: { flex: ValueConstants.one, minWidth: ValueConstants.zero, gap: spacing.md },
  grid: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  gap: { flex: ValueConstants.one },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  done: { minHeight: controlSizes.button, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center' },
});
