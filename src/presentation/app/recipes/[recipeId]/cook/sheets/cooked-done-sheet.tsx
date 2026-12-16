import { StyleSheet, View } from 'react-native';
import { BottomSheet } from '@presentation/base/widgets/sheets/bottom-sheet';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { fontSizes, lineHeights, spacing } from '@presentation/base/theme';
import { CookedPhotoDraftForm } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/cooked-photo-draft-form';
import { SheetButton } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/sheet-button';
import type { CookedPhotoOffer } from '@presentation/app/recipes/[recipeId]/cook/model/cooked-photo-offer';
import { useTranslations } from '@presentation/i18n';

export interface CookedDoneSheetProps {
  offer: CookedPhotoOffer;
}

/**
 * "Enjoy your meal!" — then, in the same sheet, the photo the cook picked.
 * One sheet because iOS drops a second modal opened while the first is closing.
 */
export const CookedDoneSheet = ({ offer }: CookedDoneSheetProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const { draft, pick, share } = offer.photo;
  return (
    <BottomSheet visible={offer.isOpen} title={draft === null ? t.cookedPhotos.doneTitle : t.cookedPhotos.sheetTitle} onClose={offer.decline}>
      {draft === null ? (
        <>
          <SizedText size={fontSizes.body} ratio={lineHeights.normal} color={colors.textMuted}>
            {t.cookedPhotos.doneBody}
          </SizedText>
          <View style={styles.actions}>
            <SheetButton label={t.cookedPhotos.notNow} onPress={offer.decline} isPrimary={false} />
            <SheetButton label={t.cookedPhotos.addPhoto} onPress={() => void pick()} isPrimary />
          </View>
        </>
      ) : (
        <CookedPhotoDraftForm draft={draft} onChooseAnother={() => void pick()} onShare={() => void share()} />
      )}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
});
