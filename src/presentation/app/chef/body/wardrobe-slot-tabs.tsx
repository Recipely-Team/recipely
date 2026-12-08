import { ScrollView, StyleSheet } from 'react-native';
import { ValueConstants } from '@core/constants';
import type { ChefLook } from '@domain/chef/chef-look';
import { ChefSlot } from '@domain/chef/chef-slot';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, fontWeights, radii, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';

export interface WardrobeSlotTabsProps {
  slot: keyof ChefLook;
  onSelect: (slot: keyof ChefLook) => void;
}

/**
 * One pill per slot (Aura, Hat, Top, Apron, Accessory); the open one is filled.
 *
 * @remarks
 * - **The strip never grows.** A `ScrollView` defaults to `flexGrow: 1`; beside the
 *   wide preview it filled the column and stretched every pill into a tall slab (Mac, 2026-11-26).
 */
export const WardrobeSlotTabs = ({ slot, onSelect }: WardrobeSlotTabsProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip} contentContainerStyle={styles.row} accessibilityRole="tablist">
      {Object.values(ChefSlot).map((key) => {
        const isOn = key === slot;
        return (
          <Pressable
            key={key}
            onPress={() => onSelect(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isOn }}
            style={[styles.tab, { backgroundColor: isOn ? colors.primary : colors.cardBackground, borderColor: isOn ? colors.primary : colors.cardBorder }]}
          >
            <SizedText size={fontSizes.small} weight={fontWeights.bold} color={isOn ? colors.primaryText : colors.text}>
              {t.chef.tabs[key]}
            </SizedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  strip: { flexGrow: ValueConstants.zero },
  row: { gap: spacing.sm, paddingBottom: spacing.xxs, alignItems: 'center' },
  tab: {
    minHeight: controlSizes.iconBtn,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.round,
    borderWidth: borderWidths.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
