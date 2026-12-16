import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { FormBanner } from '@presentation/base/widgets/feedback/form-banner';
import { BottomSheet } from '@presentation/base/widgets/sheets/bottom-sheet';
import { ConfirmBody } from '@presentation/base/widgets/sheets/confirm-body';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, fontWeights, iconSizes, lineHeights, opacities, spacing } from '@presentation/base/theme';
import { withName } from '@presentation/base/utils/with-name';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

/** One reason and its words in the reader's language. */
interface ReportOption<T extends string> {
  reason: T;
  label: string;
}

export interface ReportSheetProps<T extends string> {
  visible: boolean;
  title: string;
  options: readonly ReportOption<T>[];
  /** Who made the reported thing; the block row names them. */
  personName: string;
  isBusy: boolean;
  error: string | undefined;
  onSend: (reason: T) => void;
  onBlock: () => void;
  onClose: () => void;
}

/**
 * Report something, or block the person behind it (design spec → Report and block).
 *
 * @remarks
 * - **Send stays off** until one reason is picked.
 * - **The block question replaces the reasons in this same sheet**, because
 *   iOS will not open a second modal while the first is closing. Cancel goes
 *   back to the reasons.
 * - **Give it a new `key` per opening**; it keeps its choice while it closes.
 */
export const ReportSheet = <T extends string>(props: ReportSheetProps<T>): React.JSX.Element => {
  const { visible, title, options, personName, isBusy, error, onSend, onBlock, onClose } = props;
  const t = useTranslations();
  const colors = useTheme().colors;
  const [picked, setPicked] = useState<T | null>(null);
  const [isBlocking, setBlocking] = useState(false);

  if (isBlocking) {
    return (
      <BottomSheet visible={visible} title={withName(t.blocks.question, personName)} onClose={onClose}>
        <ConfirmBody
          message={t.blocks.body}
          confirmLabel={t.blocks.confirm}
          destructive
          loading={isBusy}
          error={error}
          onConfirm={onBlock}
          onCancel={() => setBlocking(false)}
        />
      </BottomSheet>
    );
  }

  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      <SizedText size={fontSizes.body} ratio={lineHeights.normal} color={colors.textMuted}>
        {t.cookedPhotos.reportBody}
      </SizedText>
      <View accessibilityRole="radiogroup" style={styles.reasons}>
        {options.map(({ reason, label }) => (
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
            <SizedText size={fontSizes.body} style={styles.label}>
              {label}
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
      <Pressable
        accessibilityRole="button"
        disabled={isBusy}
        onPress={() => setBlocking(true)}
        style={({ pressed }) => [styles.block, { borderTopColor: colors.border, opacity: pressed ? opacities.pressedStrong : opacities.full }]}
      >
        <Ionicons name="person-remove-outline" size={iconSizes.xl} color={colors.danger} />
        <View style={styles.label}>
          <SizedText size={fontSizes.body} weight={fontWeights.bold} color={colors.danger}>
            {withName(t.blocks.block, personName)}
          </SizedText>
          <SizedText size={fontSizes.small} color={colors.textMuted}>
            {t.blocks.blockHint}
          </SizedText>
        </View>
      </Pressable>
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
  label: {
    flex: ValueConstants.one,
  },
  error: {
    marginBottom: spacing.md,
  },
  block: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: controlSizes.searchBar + spacing.md,
    marginTop: spacing.lg,
    paddingTop: spacing.sm,
    borderTopWidth: borderWidths.hairline,
  },
});
