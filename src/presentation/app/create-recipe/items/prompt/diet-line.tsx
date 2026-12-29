import { StyleSheet, View } from 'react-native';
import { CharConstants, ValueConstants } from '@core/constants';
import { Diet } from '@domain/diet/diet';
import { kindList } from '@presentation/base/diet/kind-list';
import { useDietProfile } from '@presentation/base/hooks/diet/use-diet-profile';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontWeights, opacities, radii, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTranslations } from '@presentation/i18n';

export interface DietLineProps {
  isLeftOut: boolean;
  onToggle: () => void;
}

/** "Your diet goes with the request", above Generate, and the way to leave it out. Nothing when no diet is set. */
export const DietLine = ({ isLeftOut, onToggle }: DietLineProps): React.JSX.Element | null => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const profile = useDietProfile();
  if (profile.isEmpty()) return null;
  const parts = [
    ...(profile.diet === Diet.None ? [] : [t.diet.diets[profile.diet]]),
    ...(profile.avoids.length === ValueConstants.zero ? [] : [`${t.diet.avoid}${CharConstants.colonSpace}${kindList(t, profile.avoids)}`]),
  ];

  return (
    <View style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.cardBorder }]}>
      <View style={styles.words}>
        <ThemedText variant="caption" muted>
          {isLeftOut ? t.diet.title : t.diet.withRequest}
        </ThemedText>
        <ThemedText variant="body" muted={isLeftOut} style={[styles.summary, isLeftOut ? styles.leftOut : null]}>
          {parts.join(CharConstants.middotSpaced)}
        </ThemedText>
      </View>
      <Pressable onPress={onToggle} accessibilityRole="button" style={({ pressed }) => [styles.toggle, { opacity: pressed ? opacities.pressed : opacities.full }]}>
        <ThemedText variant="body" style={[styles.toggleLabel, { color: colors.primary }]}>
          {isLeftOut ? t.diet.useMine : t.diet.leaveOut}
        </ThemedText>
      </Pressable>
    </View>
  );
};

/** Below this the words wrap onto their own row and the button goes under them. */
const WORDS_MIN_WIDTH = 180;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
  words: { flexGrow: ValueConstants.one, flexShrink: ValueConstants.one, flexBasis: WORDS_MIN_WIDTH },
  summary: { fontWeight: fontWeights.semibold },
  leftOut: { textDecorationLine: 'line-through' },
  toggle: { minHeight: controlSizes.touchTarget, justifyContent: 'center' },
  toggleLabel: { fontWeight: fontWeights.semibold },
});
