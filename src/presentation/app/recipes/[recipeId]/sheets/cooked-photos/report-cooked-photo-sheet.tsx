import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CookedPhotoReportReason, type CookedPhotoReportReasonType } from '@domain/cooked-photos/cooked-photo-report-reason';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { FormBanner } from '@presentation/base/widgets/feedback/form-banner';
import { BottomSheet } from '@presentation/base/widgets/sheets/bottom-sheet';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontSizes, iconSizes, lineHeights, spacing } from '@presentation/base/theme';
import { reportReasonLabel } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/report-reason-label';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

export interface ReportCookedPhotoSheetProps {
  visible: boolean;
  isBusy: boolean;
  error: string | undefined;
  onSend: (reason: CookedPhotoReportReasonType) => void;
  onClose: () => void;
}

const REASONS = Object.values(CookedPhotoReportReason);

/** Why a photo is being reported; Send stays off until one reason is picked. */
export const ReportCookedPhotoSheet = ({ visible, isBusy, error, onSend, onClose }: ReportCookedPhotoSheetProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const [picked, setPicked] = useState<CookedPhotoReportReasonType | null>(null);

  return (
    <BottomSheet visible={visible} title={t.cookedPhotos.reportTitle} onClose={onClose}>
      <SizedText size={fontSizes.body} ratio={lineHeights.normal} color={colors.textMuted}>
        {t.cookedPhotos.reportBody}
      </SizedText>
      <View accessibilityRole="radiogroup" style={styles.reasons}>
        {REASONS.map((reason) => (
          <Pressable
            key={reason}
            accessibilityRole="radio"
            accessibilityState={{ checked: picked === reason }}
            disabled={isBusy}
            onPress={() => setPicked(reason)}
            style={styles.reason}
          >
            <Ionicons
              name={picked === reason ? 'radio-button-on' : 'radio-button-off'}
              size={iconSizes.xl}
              color={picked === reason ? colors.primary : colors.textMuted}
            />
            <SizedText size={fontSizes.body} style={styles.reasonLabel}>
              {reportReasonLabel(t, reason)}
            </SizedText>
          </Pressable>
        ))}
      </View>
      {error === undefined ? null : (
        <View style={styles.error}>
          <FormBanner message={error} />
        </View>
      )}
      <PrimaryButton
        label={t.cookedPhotos.sendReport}
        loading={isBusy}
        disabled={picked === null}
        onPress={() => {
          if (picked !== null) onSend(picked);
        }}
      />
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  reasons: {
    marginVertical: spacing.md,
  },
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: controlSizes.buttonSm,
  },
  reasonLabel: {
    flex: ValueConstants.one,
  },
  error: {
    marginBottom: spacing.md,
  },
});
