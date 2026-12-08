import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { spacing, fontSizes, controlSizes, iconSizes, fontWeights, maxFontScales } from '@presentation/base/theme';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTranslations } from '@presentation/i18n';
import type { TabBarKey } from '@presentation/base/widgets/navigation/tab-bar-key';
import type { TabItem } from '@presentation/base/widgets/navigation/tab-item';
import { ValueConstants } from '@core/constants';
import { TabIcon } from '@presentation/base/widgets/navigation/tab-icon';
import { TabIconFamily } from '@presentation/base/widgets/navigation/tab-icon-family';

export interface TabBarProps {
  active: TabBarKey;
  onChange: (key: TabBarKey) => void;
}

/**
 * Bottom navigation bar with icon-and-label tabs for the five main sections —
 * Recipes, My Recipes, Chefs, Diary, Profile (design spec → Chefs tab §5).
 * Each tab shares the width equally. Returns null on the web shell — the
 * WebHeader replaces it there.
 *
 * @remarks
 * - **The bar grows with the text** (`minHeight`, rule 6b): a fixed height
 *   clipped icon and label at large Dynamic Type. Labels are `micro` (11), not
 *   the 10 pt they were, and the row is a `tablist` so TalkBack says "tab 2 of 5".
 * - **A label is never cut.** At the largest Android text every label read
 *   "Recip…", "My Re…": a tab cannot widen. Labels stay on one line and shrink
 *   only as far as they must (`adjustsFontSizeToFit`); two lines made Android
 *   break the words themselves ("My Re / cipes").
 */
export const TabBar = ({ active, onChange }: TabBarProps): React.JSX.Element | null => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const insets = useSafeAreaInsets();
  const { hasTopNavigation } = useLayout();
  const bottomPad = Math.max(insets.bottom, spacing.md);
  if (hasTopNavigation) return null;

  const tabs: TabItem<TabBarKey>[] = [
    { key: 'recipes', label: t.navigation.recipes, icon: { family: TabIconFamily.Ionicons, name: 'restaurant-outline' } },
    { key: 'myRecipes', label: t.navigation.myRecipes, icon: { family: TabIconFamily.Ionicons, name: 'bookmark-outline' } },
    { key: 'chefs', label: t.navigation.chefs, icon: { family: TabIconFamily.Material, name: 'chef-hat' } },
    { key: 'diary', label: t.navigation.diary, icon: { family: TabIconFamily.Ionicons, name: 'calendar-outline' } },
    { key: 'profile', label: t.navigation.profile, icon: { family: TabIconFamily.Ionicons, name: 'person-outline' } },
  ];

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.container,
        {
          backgroundColor: colors.tabBarBackground,
          borderTopColor: colors.tabBarBorder,
          paddingBottom: bottomPad,
          minHeight: controlSizes.tabBar + bottomPad,
        },
      ]}
    >
      {tabs.map((tab) => {
        const isActive = active === tab.key;
        const tint = isActive ? colors.tabBarActive : colors.tabBarInactive;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={tab.label}
            onPress={() => onChange(tab.key)}
            style={styles.tab}
          >
            <TabIcon icon={tab.icon} active={isActive} size={iconSizes.xxl} color={tint} />
            <ThemedText
              variant="caption"
              numberOfLines={ValueConstants.one}
              adjustsFontSizeToFit
              minimumFontScale={maxFontScales.tabLabelFloor}
              style={[
                styles.label,
                {
                  color: tint,
                  fontWeight: isActive ? fontWeights.bold : fontWeights.medium,
                },
              ]}
            >
              {tab.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tab: {
    flex: ValueConstants.one,
    flexBasis: ValueConstants.zero,
    minWidth: ValueConstants.zero,
    paddingHorizontal: spacing.xxs,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.sm,
    gap: spacing.xxs,
  },
  label: {
    fontSize: fontSizes.micro,
    maxWidth: '100%',
    textAlign: 'center',
  },
});
