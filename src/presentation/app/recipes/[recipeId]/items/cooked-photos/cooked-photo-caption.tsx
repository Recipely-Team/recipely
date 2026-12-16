import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { AvatarImage } from '@presentation/base/widgets/media/avatar-image';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { avatarSizes, borderWidths, BrandColors, controlSizes, fontSizes, fontWeights, opacities, radii, spacing } from '@presentation/base/theme';
import { formatTimeAgo } from '@presentation/base/utils/format-time-ago';
import { cookedPhotoSizes } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-sizes';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';

export interface CookedPhotoCaptionProps {
  photo: CookedPhotoEntity;
  isOwn: boolean;
  actionLabel: string;
  onAction: () => void;
}

/** Under the open photo: who cooked it, when, and the one thing this viewer can do with it. */
export const CookedPhotoCaption = ({ photo, isOwn, actionLabel, onAction }: CookedPhotoCaptionProps): React.JSX.Element => {
  const t = useTranslations();
  return (
    <View style={styles.row}>
      <AvatarImage uri={photo.cookPhotoUrl ?? undefined} name={photo.cookDisplayName} size={avatarSizes.sm} />
      <View style={styles.text}>
        <SizedText size={fontSizes.body} weight={fontWeights.bold} color={BrandColors.white}>
          {isOwn ? t.cookedPhotos.you : photo.cookDisplayName}
        </SizedText>
        <SizedText size={fontSizes.caption} color={BrandColors.white}>
          {formatTimeAgo(t, photo.createdAt)}
        </SizedText>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onAction}
        style={({ pressed }) => [styles.action, { opacity: pressed ? opacities.pressedStrong : opacities.full }]}
      >
        <SizedText size={fontSizes.medium} weight={fontWeights.semibold} color={BrandColors.white}>
          {actionLabel}
        </SizedText>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  text: {
    flexGrow: ValueConstants.one,
    flexShrink: ValueConstants.one,
    flexBasis: cookedPhotoSizes.tileWidth,
  },
  action: {
    minHeight: controlSizes.touchTarget,
    paddingHorizontal: spacing.lg2,
    paddingVertical: spacing.sm,
    borderRadius: radii.round,
    borderWidth: borderWidths.hairline,
    borderColor: BrandColors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
