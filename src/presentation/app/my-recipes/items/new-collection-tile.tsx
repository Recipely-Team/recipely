import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ValueConstants } from '@core/constants';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTranslations } from '@presentation/i18n';

export interface NewCollectionTileProps {
  width: number;
  onPress: () => void;
}

/** The strip's first tile: a dashed square with a plus, "New collection" under it. */
export const NewCollectionTile = ({ width, onPress }: NewCollectionTileProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.tile, { width, opacity: pressed ? opacities.pressedSubtle : opacities.full }]}
    >
      <View style={[styles.square, { borderColor: colors.primary, backgroundColor: colors.chipBackground }]}>
        <Ionicons name="add" size={iconSizes.brandInline} color={colors.primary} />
      </View>
      <SizedText size={fontSizes.medium} weight={fontWeights.bold} color={colors.primary} numberOfLines={ValueConstants.two}>
        {t.collections.newCollection}
      </SizedText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  tile: { gap: spacing.xs },
  square: {
    aspectRatio: ValueConstants.one,
    borderRadius: radii.lg,
    borderWidth: borderWidths.thin,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
