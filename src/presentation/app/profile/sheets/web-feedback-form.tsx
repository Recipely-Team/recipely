import { StyleSheet, View } from 'react-native';
import { ReadableTextInput } from '@presentation/base/widgets/inputs/readable-text-input';
import { AutoGrowTextInput } from '@presentation/base/widgets/inputs/auto-grow-text-input';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, radii, fontSizes, fontWeights, letterSpacings, controlSizes, borderWidths } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { upperCase } from '@presentation/i18n/upper-case';

export interface WebFeedbackFormProps {
  subject: string;
  message: string;
  onChangeSubject: (value: string) => void;
  onChangeMessage: (value: string) => void;
  showError: boolean;
}

/** Form body for the web feedback modal: subtitle, title + message inputs, and an error banner. */
export const WebFeedbackForm = ({
  subject,
  message,
  onChangeSubject,
  onChangeMessage,
  showError,
}: WebFeedbackFormProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;

  return (
    <View style={styles.wrap}>
      <ThemedText variant="body" muted>{t.support.subtitle}</ThemedText>
      <View style={styles.field}>
        <ThemedText variant="caption" muted style={styles.fieldLabel}>
          {upperCase(t.support.subject)}
        </ThemedText>
        <ReadableTextInput
          value={subject}
          onChangeText={onChangeSubject}
          placeholder={t.support.subjectPlaceholder}
          placeholderTextColor={colors.textMuted}
          returnKeyType="next"
          style={[
            styles.input,
            { color: colors.text, backgroundColor: colors.background, borderColor: colors.cardBorder },
          ]}
        />
      </View>
      <View style={styles.field}>
        <ThemedText variant="caption" muted style={styles.fieldLabel}>
          {upperCase(t.support.message)}
        </ThemedText>
        <AutoGrowTextInput
          value={message}
          onChangeText={onChangeMessage}
          placeholder={t.support.messagePlaceholder}
          placeholderTextColor={colors.textMuted}
          minHeight={controlSizes.messageField}
          style={[
            styles.input,
            styles.textArea,
            { color: colors.text, backgroundColor: colors.background, borderColor: colors.cardBorder },
          ]}
        />
      </View>
      {showError ? (
        <ThemedText variant="caption" style={[styles.errorText, { color: colors.danger }]}>
          {t.support.error}
        </ThemedText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.lg,
  },
  field: {
    gap: spacing.xs,
  },
  fieldLabel: {
    fontWeight: fontWeights.bold,
    letterSpacing: letterSpacings.wide,
  },
  input: {
    minHeight: controlSizes.inputSm,
    borderRadius: radii.lg,
    borderWidth: borderWidths.thin,
    paddingHorizontal: spacing.md,
    fontSize: fontSizes.body,
  },
  textArea: {
    paddingTop: spacing.md,
  },
  errorText: {
    fontWeight: fontWeights.semibold,
  },
});
