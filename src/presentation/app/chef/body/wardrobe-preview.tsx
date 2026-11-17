import { StyleSheet, View } from 'react-native';
import { ValueConstants, CharConstants } from '@core/constants';
import type { ChefLook } from '@domain/chef/chef-look';
import { ChefSlot } from '@domain/chef/chef-slot';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, fontSizes, radii, spacing } from '@presentation/base/theme';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { ChefAvatar } from '@presentation/base/widgets/chef/chef-avatar';
import { ChefFrame } from '@presentation/base/widgets/chef/model/chef-frame';
import { useTranslations } from '@presentation/i18n';

export interface WardrobePreviewProps {
  look: ChefLook;
  size: number;
}

/** The big chef on top of the wardrobe, breathing, with what it wears in words under it. */
export const WardrobePreview = ({ look, size }: WardrobePreviewProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const worn = Object.values(ChefSlot)
    .map((slot) => look[slot])
    .filter((id) => id !== 'none')
    .map((id) => t.chef.items[id as keyof typeof t.chef.items])
    .join(CharConstants.middotSpaced);
  return (
    <View style={styles.wrap}>
      <View
        style={[styles.card, { backgroundColor: colors.primaryLight, borderColor: colors.cardBorder }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t.chef.previewA11y.replace('{items}', worn)}
      >
        <ChefAvatar size={size} look={look} frame={ChefFrame.Full} />
      </View>
      <SizedText size={fontSizes.small} color={colors.textSubtle} style={styles.worn}>
        {worn.length > ValueConstants.zero ? worn : CharConstants.empty}
      </SizedText>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.sm },
  card: { alignSelf: 'stretch', alignItems: 'center', borderRadius: radii.xxl, borderWidth: borderWidths.hairline, padding: spacing.lg },
  worn: { textAlign: 'center' },
});
