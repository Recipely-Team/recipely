import { ScrollView, StyleSheet, View } from 'react-native';
import { CharConstants, ValueConstants } from '@core/constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dietStore } from '@application/diet/diet-store';
import { AVOIDABLE_KINDS } from '@domain/diet/avoidable-kinds';
import { Diet } from '@domain/diet/diet';
import type { DietProfile } from '@domain/diet/diet-profile';
import { DietChip } from '@presentation/app/diet/items/diet-chip';
import { kindList } from '@presentation/base/diet/kind-list';
import { useAssistantScrollable } from '@presentation/base/hooks/assistant/actions/use-assistant-scrollable';
import { useAssistantScreenContent } from '@presentation/base/hooks/assistant/use-assistant-screen-content';
import { useAssistantScreenReading } from '@presentation/base/hooks/assistant/use-assistant-screen-reading';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';
import { useDietProfile } from '@presentation/base/hooks/diet/use-diet-profile';
import { useGoBackOrHome } from '@presentation/base/hooks/navigation/use-go-back-or-home';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, spacing } from '@presentation/base/theme';
import { InfoLine } from '@presentation/base/widgets/diet/info-line';
import { PageTitle } from '@presentation/base/widgets/head/page-title';
import { ResponsiveContainer } from '@presentation/base/widgets/layout/responsive-container';
import { TitleBar } from '@presentation/base/widgets/navigation/title-bar';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTranslations } from '@presentation/i18n';
import { upperCase } from '@presentation/i18n/upper-case';

const DIETS = Object.values(Diet);

/** The catalogue holds the word as it reads inside a sentence; a chip starts with a capital. */
const chipLabel = (word: string): string => {
  const [first = CharConstants.empty, ...rest] = word;
  return upperCase(first) + rest.join(CharConstants.empty);
};

/** /diet: how the person eats and what they avoid. Saved on the tap, on this device only, signed in or not. */
export const DietScreen = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const insets = useSafeAreaInsets();
  const goBackOrHome = useGoBackOrHome();
  const scrollable = useAssistantScrollable();
  const userId = useSignedInUserId();
  const profile = useDietProfile();
  const save = (next: DietProfile): void => void dietStore.getState().save(userId, next);

  const describe = (): string => `diet=${profile.diet} avoids=${profile.avoids.join(CharConstants.comma)}`;
  useAssistantScreenContent(describe);
  useAssistantScreenReading(() => `${t.diet.diets[profile.diet]}. ${t.diet.avoid}: ${kindList(t, profile.avoids)}`);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <PageTitle subject={t.diet.title} />
      <ResponsiveContainer route="diet" gutter={false} fill>
        <TitleBar title={t.diet.title} onBack={goBackOrHome} />
        <ScrollView {...scrollable} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + controlSizes.fab + spacing.xxl }]}>
          <ThemedText variant="body">{t.diet.intro}</ThemedText>
          <InfoLine text={t.diet.caution} />

          <ThemedText variant="subtitle" accessibilityRole="header" style={styles.heading}>
            {t.diet.eat}
          </ThemedText>
          <View accessibilityRole="radiogroup" accessibilityLabel={t.diet.eat} style={styles.chips}>
            {DIETS.map((diet) => (
              <DietChip key={diet} role="radio" label={t.diet.diets[diet]} isOn={profile.diet === diet} onPress={() => save(profile.withDiet(diet))} />
            ))}
          </View>

          <ThemedText variant="subtitle" accessibilityRole="header" style={styles.heading}>
            {t.diet.avoid}
          </ThemedText>
          <View style={styles.chips}>
            {AVOIDABLE_KINDS.map((kind) => {
              const isOn = profile.avoids.includes(kind);
              return (
                <DietChip key={kind} role="checkbox" label={chipLabel(t.diet.kinds[kind])} isOn={isOn} onPress={() => save(profile.withAvoided(kind, !isOn))} />
              );
            })}
          </View>

          <View style={styles.heading}>
            <InfoLine text={t.diet.stays} />
          </View>
        </ScrollView>
      </ResponsiveContainer>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: ValueConstants.one },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.md },
  heading: { marginTop: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});

export default DietScreen;
