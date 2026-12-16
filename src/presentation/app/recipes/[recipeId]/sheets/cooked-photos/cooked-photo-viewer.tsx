import { useState } from 'react';
import { Modal, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CookedPhotoReportReason } from '@domain/cooked-photos/cooked-photo-report-reason';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import { MediaType } from '@domain/recipes/media/media-type';
import { isWeb } from '@infrastructure/constants/platform';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { ConfirmSheet } from '@presentation/base/widgets/sheets/confirm-sheet';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { BrandColors, controlSizes, fontSizes, fontWeights, iconSizes, radii, spacing } from '@presentation/base/theme';
import { usePhotoArrowKeys } from '@presentation/app/recipes/[recipeId]/hooks/photos/use-photo-arrow-keys';
import { useCookedPhotoRemoval } from '@presentation/app/recipes/[recipeId]/hooks/cooked-photos/use-cooked-photo-removal';
import { CookedPhotoCaption } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/cooked-photo-caption';
import { WholePhoto } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/whole-photo';
import { PhotoArrows } from '@presentation/app/recipes/[recipeId]/items/media/photo-arrows';
import { PhotoPager } from '@presentation/app/recipes/[recipeId]/items/media/photo-pager';
import { cookedPhotoSizes } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-sizes';
import { fillPhotoPosition } from '@presentation/app/recipes/[recipeId]/model/photos/fill-photo-position';
import { reportReasonLabel } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/report-reason-label';
import { ReportSheet } from '@presentation/app/recipes/[recipeId]/sheets/report/report-sheet';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

export interface CookedPhotoViewerProps {
  recipeId: string;
  photos: readonly CookedPhotoEntity[];
  total: number;
  initialIndex: number;
  userId: string | null;
  isRecipeOwner: boolean;
  onLoadMore: () => void;
  /** A guest pressed Report. The section closes the viewer and asks them to sign in. */
  onSignInToReport: () => void;
  onClose: () => void;
}

/** Photos left before the end at which the next page is asked for. */
const LOAD_AHEAD = 2;
const REASONS = Object.values(CookedPhotoReportReason);

/**
 * The cooked photos one at a time: full screen on a phone, a centred dialog on
 * a wide window, on black in both schemes.
 *
 * @remarks
 * - **One action per viewer**: their own photo is deleted, a photo on their
 *   recipe is removed, anyone else's is reported (or its cook blocked).
 * - **The confirm and report sheets live inside this modal**, because iOS only
 *   presents a second modal from the one in front.
 */
export const CookedPhotoViewer = (props: CookedPhotoViewerProps): React.JSX.Element | null => {
  const { recipeId, photos, total, userId, isRecipeOwner, onClose } = props;
  const t = useTranslations();
  const colors = useTheme().colors;
  const insets = useSafeAreaInsets();
  const { isExpanded } = useLayout();
  const viewport = useWindowDimensions();
  const [active, setActive] = useState(props.initialIndex);
  const [frame, setFrame] = useState({ width: ValueConstants.zero, height: ValueConstants.zero });
  const [isAsking, setAsking] = useState(false);
  // Keys the report sheet, so every opening starts on the reasons.
  const [opening, setOpening] = useState<number>(ValueConstants.zero);
  const removal = useCookedPhotoRemoval(recipeId, onClose);

  const current = Math.min(active, photos.length - ValueConstants.one);
  const goTo = (index: number): void => {
    if (index < ValueConstants.zero || index >= photos.length) return;
    setActive(index);
    if (index >= photos.length - LOAD_AHEAD) props.onLoadMore();
  };
  const step = (delta: number): void => goTo(current + delta);
  usePhotoArrowKeys(!isAsking, step);

  const photo = photos[current];
  if (photo === undefined) return null;

  const isOwn = photo.isCookedBy(userId);
  const canTakeDown = isOwn || isRecipeOwner;
  const actionLabel = isOwn ? t.cookedPhotos.delete : isRecipeOwner ? t.cookedPhotos.remove : t.cookedPhotos.report;
  const onAction = (): void => {
    if (!canTakeDown && userId === null) props.onSignInToReport();
    else {
      setOpening((n) => n + ValueConstants.one);
      setAsking(true);
    }
  };
  const stopAsking = (): void => {
    if (removal.isBusy) return;
    removal.clearError();
    setAsking(false);
  };
  const onLayout = (event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;
    setFrame({ width: Math.round(width), height: Math.round(height) });
  };

  return (
    <Modal visible transparent={isExpanded} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.root, isExpanded ? [styles.centred, { backgroundColor: colors.overlay }] : null]}>
        {isExpanded ? <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} /> : null}
        <View
          accessibilityViewIsModal
          style={[
            styles.panel,
            isExpanded
              ? styles.dialog
              : { flex: ValueConstants.one, paddingTop: insets.top, paddingBottom: insets.bottom + spacing.md },
          ]}
        >
          <View style={styles.top}>
            <Pressable accessibilityRole="button" accessibilityLabel={t.common.close} onPress={onClose} style={styles.close}>
              <Ionicons name="close" size={iconSizes.xxl} color={BrandColors.white} />
            </Pressable>
            <SizedText size={fontSizes.medium} weight={fontWeights.semibold} color={BrandColors.white}>
              {fillPhotoPosition(t.photoViewer.counter, current, total)}
            </SizedText>
            <View style={styles.close} />
          </View>
          <View
            onLayout={onLayout}
            style={isExpanded ? { height: viewport.height * cookedPhotoSizes.viewerPhotoHeightShare } : styles.frame}
          >
            {frame.width > ValueConstants.zero ? (
              <PhotoPager
                media={photos.map(({ id, url }) => ({ id, url, type: MediaType.Image }))}
                width={frame.width}
                height={frame.height}
                current={current}
                onSwipe={goTo}
                renderPhoto={(item, label) => <WholePhoto url={item.url} accessibilityLabel={label} />}
              />
            ) : null}
            {isExpanded || isWeb() ? <PhotoArrows current={current} total={photos.length} revealed onStep={step} /> : null}
          </View>
          <CookedPhotoCaption photo={photo} isOwn={isOwn} actionLabel={actionLabel} onAction={onAction} />
        </View>
      </View>
      {canTakeDown ? (
        <ConfirmSheet
          visible={isAsking}
          destructive
          title={isOwn ? t.cookedPhotos.deleteTitle : t.cookedPhotos.removeTitle}
          message={isOwn ? t.cookedPhotos.deleteBody : t.cookedPhotos.removeBody}
          confirmLabel={actionLabel}
          loading={removal.isBusy}
          error={removal.error}
          onConfirm={() => void removal.remove(photo.id)}
          onClose={stopAsking}
        />
      ) : (
        <ReportSheet
          key={opening}
          visible={isAsking}
          title={t.cookedPhotos.reportTitle}
          options={REASONS.map((reason) => ({ reason, label: reportReasonLabel(t, reason) }))}
          personName={photo.cookDisplayName}
          isBusy={removal.isBusy}
          error={removal.error}
          onSend={(reason) => void removal.report(photo.id, reason)}
          onBlock={() => void removal.blockCook(photo)}
          onClose={stopAsking}
        />
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: ValueConstants.one,
  },
  centred: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  panel: {
    backgroundColor: BrandColors.black,
  },
  dialog: {
    width: '100%',
    maxWidth: cookedPhotoSizes.viewerMaxWidth,
    borderRadius: radii.xl,
    overflow: 'hidden',
    paddingBottom: spacing.lg,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
  },
  // Pinned: a circle round an icon, no text in it.
  close: {
    width: controlSizes.touchTarget,
    height: controlSizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    flex: ValueConstants.one,
  },
});
