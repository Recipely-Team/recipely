import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { RecipeImage } from '@presentation/base/widgets/media/recipe-image';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { FormBanner } from '@presentation/base/widgets/feedback/form-banner';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { fontSizes, fontWeights, lineHeights, radii, spacing } from '@presentation/base/theme';
import { SheetButton } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/sheet-button';
import { CookedPhotoDraftStatus } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft-status';
import { cookedPhotoSizes } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-sizes';
import type { CookedPhotoDraft } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

export interface CookedPhotoDraftFormProps {
  draft: CookedPhotoDraft;
  onChooseAnother: () => void;
  onShare: () => void;
}

/** The picked photo, who will see it, and what the check said about it. */
export const CookedPhotoDraftForm = ({ draft, onChooseAnother, onShare }: CookedPhotoDraftFormProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const isChecking = draft.status === CookedPhotoDraftStatus.Checking;
  const isRejected = draft.status === CookedPhotoDraftStatus.Rejected;

  return (
    <View style={styles.form}>
      <View style={styles.frame}>
        <RecipeImage uri={draft.photo.uri} accessibilityLabel={t.cookedPhotos.sheetTitle} style={[styles.photo, { backgroundColor: colors.skeleton }]} />
        {isChecking ? (
          <View accessibilityLiveRegion="polite" style={[styles.band, { backgroundColor: colors.overlay }]}>
            <ActivityIndicator color={colors.onOverlay} />
            <SizedText size={fontSizes.caption} weight={fontWeights.semibold} color={colors.onOverlay} style={styles.bandText}>
              {t.cookedPhotos.checking}
            </SizedText>
          </View>
        ) : null}
      </View>
      {draft.message !== null ? (
        <FormBanner message={draft.message} />
      ) : (
        <SizedText size={fontSizes.caption} ratio={lineHeights.normal} color={colors.textMuted} style={styles.note}>
          {t.cookedPhotos.note}
        </SizedText>
      )}
      <View style={styles.actions}>
        <SheetButton label={t.cookedPhotos.chooseAnother} onPress={onChooseAnother} isPrimary={isRejected} disabled={isChecking} />
        {isRejected ? null : <SheetButton label={t.cookedPhotos.share} onPress={onShare} isPrimary disabled={isChecking} />}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  form: {
    gap: spacing.lg,
  },
  frame: {
    width: '100%',
    maxWidth: cookedPhotoSizes.sheetPhotoMaxWidth,
    alignSelf: 'center',
    borderRadius: radii.xl,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    aspectRatio: cookedPhotoSizes.photoRatio,
  },
  band: {
    position: 'absolute',
    start: ValueConstants.zero,
    end: ValueConstants.zero,
    bottom: ValueConstants.zero,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  bandText: {
    flexShrink: ValueConstants.one,
  },
  note: {
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});
