import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ValueConstants } from '@core/constants';
import type { Failure } from '@core/failure';
import { ErrorMessageKey } from '@core/failure/error-message-key';
import { CollectionLimits } from '@domain/collections/collection-limits';
import { CollectionName } from '@domain/collections/collection-name';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, fontWeights, opacities, radii, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { ReadableTextInput } from '@presentation/base/widgets/inputs/readable-text-input';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTranslations } from '@presentation/i18n';

export interface CollectionNameFormProps {
  initialName: string;
  confirmLabel: string;
  /** Resolves `null` when the name was taken in; a failure keeps the form open. */
  onSubmit: (name: string) => Promise<Failure | null>;
  onCancel: () => void;
}

/**
 * Names a collection: the field, its hint or error, and Cancel / Create.
 *
 * @remarks
 * - **Create waits for a usable name** — empty, or the error the server last gave, disables it.
 * - **A taken name or a full set of collections shows under the field**; anything else is a toast.
 */
export const CollectionNameForm = ({ initialName, confirmLabel, onSubmit, onCancel }: CollectionNameFormProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setBusy] = useState(false);
  const isUsable = CollectionName.create(name).ok && error === null;

  const submit = async (): Promise<void> => {
    if (!isUsable || isBusy) return;
    setBusy(true);
    const failure = await onSubmit(name);
    setBusy(false);
    if (failure === null) return;
    if (failure.messageKey === ErrorMessageKey.collectionNameTaken) setError(t.collections.nameTaken);
    else if (failure.messageKey === ErrorMessageKey.collectionsFull) setError(t.collections.full);
    else showErrorToast(failure);
  };

  return (
    <View style={styles.root}>
      <ThemedText variant="caption" muted>
        {t.collections.nameLabel}
      </ThemedText>
      <ReadableTextInput
        value={name}
        onChangeText={(text) => {
          setName(text);
          setError(null);
        }}
        accessibilityLabel={t.collections.nameLabel}
        placeholder={t.collections.namePlaceholder}
        placeholderTextColor={colors.textMuted}
        maxLength={CollectionLimits.nameMaxLength}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => void submit()}
        style={[
          styles.input,
          { color: colors.text, backgroundColor: colors.inputBackground, borderColor: error === null ? colors.inputBorderFocused : colors.danger },
        ]}
      />
      <ThemedText variant="caption" accessibilityLiveRegion="polite" style={{ color: error === null ? colors.textSubtle : colors.danger }}>
        {error ?? t.collections.nameHint}
      </ThemedText>
      <View style={styles.buttons}>
        <Pressable
          onPress={onCancel}
          accessibilityRole="button"
          style={({ pressed }) => [styles.cancel, { borderColor: colors.border, opacity: pressed ? opacities.pressed : opacities.full }]}
        >
          <SizedText size={fontSizes.body} weight={fontWeights.semibold}>
            {t.collections.cancel}
          </SizedText>
        </Pressable>
        <View style={styles.confirm}>
          <PrimaryButton label={confirmLabel} onPress={() => void submit()} loading={isBusy} disabled={!isUsable} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { gap: spacing.xs },
  input: {
    minHeight: controlSizes.buttonSm,
    paddingHorizontal: spacing.md,
    fontSize: fontSizes.body,
    borderRadius: radii.md,
    borderWidth: borderWidths.thin,
  },
  buttons: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  cancel: {
    flex: ValueConstants.one,
    minHeight: controlSizes.button,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirm: { flex: ValueConstants.one },
});
