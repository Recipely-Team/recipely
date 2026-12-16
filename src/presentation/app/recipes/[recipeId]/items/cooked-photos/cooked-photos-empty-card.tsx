import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { cookedPhotoSizes } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-sizes';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

export interface CookedPhotosEmptyCardProps {
  onAdd: () => void;
}

/** The section before anyone added a photo. The button drops under the text when they no longer fit side by side. */
export const CookedPhotosEmptyCard = ({ onAdd }: CookedPhotosEmptyCardProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}>
      <View style={[styles.disc, { backgroundColor: colors.chipBackground }]}>
        <Ionicons name="camera-outline" size={iconSizes.xxl} color={colors.primary} />
      </View>
      <View style={styles.text}>
        <SizedText size={fontSizes.body} weight={fontWeights.bold}>
          {t.cookedPhotos.emptyTitle}
        </SizedText>
        <SizedText size={fontSizes.caption} color={colors.textMuted}>
          {t.cookedPhotos.emptyBody}
        </SizedText>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onAdd}
        style={({ pressed }) => [styles.button, { backgroundColor: colors.primary, opacity: pressed ? opacities.pressedSubtle : opacities.full }]}
      >
        <SizedText size={fontSizes.medium} weight={fontWeights.bold} color={colors.primaryText}>
          {t.cookedPhotos.addPhoto}
        </SizedText>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.xl,
    borderWidth: borderWidths.hairline,
  },
  // Pinned: a circle round an icon, no text in it.
  disc: {
    width: controlSizes.touchTarget,
    height: controlSizes.touchTarget,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flexGrow: ValueConstants.one,
    flexShrink: ValueConstants.one,
    flexBasis: cookedPhotoSizes.tileWidth,
    gap: spacing.xxs,
  },
  button: {
    minHeight: controlSizes.touchTarget,
    paddingHorizontal: spacing.lg2,
    paddingVertical: spacing.sm,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
