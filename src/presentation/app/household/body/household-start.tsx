import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CharConstants, ValueConstants } from '@core/constants';
import { isBlank } from '@core/guards/type-guards';
import { HouseholdCard } from '@presentation/app/household/items/household-card';
import { HouseholdPrivateLine } from '@presentation/app/household/items/household-private-line';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, fontWeights, opacities, radii, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { ReadableTextInput } from '@presentation/base/widgets/inputs/readable-text-input';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTranslations } from '@presentation/i18n';

/** Room for the dash and a stray space around the eight characters. */
const CODE_FIELD_MAX = 12;
/** Below this the button goes under the field. */
const CODE_FIELD_MIN_WIDTH = 160;

export interface HouseholdStartProps {
  isPending: boolean;
  onStart: () => void;
  onCode: (code: string) => void;
}

/** For somebody in no household: start one, or type the code of another. */
export const HouseholdStart = ({ isPending, onStart, onCode }: HouseholdStartProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const [code, setCode] = useState<string>(CharConstants.empty);
  const isEmpty = isBlank(code);
  const submit = (): void => {
    if (!isEmpty) onCode(code);
  };
  return (
    <>
      <SizedText size={fontSizes.subheading} weight={fontWeights.bold} accessibilityRole="header">
        {t.household.startTitle}
      </SizedText>
      <SizedText size={fontSizes.body}>{t.household.startBody}</SizedText>
      <HouseholdPrivateLine />
      <PrimaryButton label={t.household.start} onPress={onStart} loading={isPending} />
      <View style={styles.codeCard}>
        <HouseholdCard>
          <SizedText size={fontSizes.body} weight={fontWeights.bold} accessibilityRole="header">
            {t.household.haveCode}
          </SizedText>
          <View style={styles.codeRow}>
            <ReadableTextInput
              value={code}
              onChangeText={setCode}
              accessibilityLabel={t.household.codeLabel}
              placeholder={t.household.codeLabel}
              placeholderTextColor={colors.textMuted}
              maxLength={CODE_FIELD_MAX}
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              returnKeyType="go"
              onSubmitEditing={submit}
              style={[styles.input, { color: colors.text, backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}
            />
            <Pressable
              onPress={submit}
              disabled={isEmpty}
              accessibilityRole="button"
              accessibilityState={{ disabled: isEmpty }}
              style={({ pressed }) => [styles.join, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed || isEmpty ? opacities.pressed : opacities.full }]}
            >
              <SizedText size={fontSizes.body} weight={fontWeights.semibold}>
                {t.household.join}
              </SizedText>
            </Pressable>
          </View>
        </HouseholdCard>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  codeCard: { marginTop: spacing.md },
  codeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  input: {
    flexGrow: ValueConstants.one,
    flexBasis: CODE_FIELD_MIN_WIDTH,
    minWidth: ValueConstants.zero,
    minHeight: controlSizes.buttonSm,
    paddingHorizontal: spacing.md,
    fontSize: fontSizes.body,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
  join: { minHeight: controlSizes.buttonSm, justifyContent: 'center', paddingHorizontal: spacing.lg, borderRadius: radii.round, borderWidth: borderWidths.hairline },
});
