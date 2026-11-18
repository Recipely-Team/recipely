import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ValueConstants } from '@core/constants';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontSizes, iconSizes, radii, spacing } from '@presentation/base/theme';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { ResponsiveContainer } from '@presentation/base/widgets/layout/responsive-container';
import { useAssistantScrollable } from '@presentation/base/hooks/assistant/actions/use-assistant-scrollable';
import { RoutePaths } from '@presentation/base/constants';
import { useTranslations } from '@presentation/i18n';
import { GameEntries } from '@presentation/app/games/shared/game-entries';
import { useOpenGame } from '@presentation/app/games/shared/use-open-game';
import { GameCard } from '@presentation/app/games/items/game-card';
import { GamesMetrics as M } from '@presentation/app/games/model/games-metrics';

/**
 * The Games hub (Profile → Games, flag `games`): the chef's games as cards.
 *
 * @remarks
 * - **Composition only.** A card opens the game: full screen in the app on phones, a new tab on
 *   the game's own origin on the web (`useOpenGame`).
 * - **Phone:** one column. **Wide:** two.
 */
export const GamesScreen = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isExpanded } = useLayout();
  const scrollable = useAssistantScrollable();
  const openGame = useOpenGame();
  const columns = isExpanded ? M.columnsWide : ValueConstants.one;
  const rows: (typeof GameEntries)[number][][] = [];
  for (let i = ValueConstants.zero; i < GameEntries.length; i += columns) rows.push(GameEntries.slice(i, i + columns));
  const close = (): void => (router.canGoBack() ? router.back() : router.replace(RoutePaths.profile));

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ResponsiveContainer route="games" gutter={false} fill>
        <View style={styles.header}>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t.games.back} style={[styles.back, { backgroundColor: colors.chipBackground }]}>
            <Ionicons name="chevron-back" size={iconSizes.md} color={colors.text} />
          </Pressable>
          <ThemedText variant="headline" accessibilityRole="header">
            {t.games.title}
          </ThemedText>
        </View>
        <ScrollView {...scrollable} contentContainerStyle={[styles.body, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <SizedText size={fontSizes.small} color={colors.textSubtle}>
            {t.games.subtitle}
          </SizedText>
          {rows.map((row, r) => (
            <View key={r} style={styles.row}>
              {row.map((g) => (
                <GameCard
                  key={g.link.id}
                  name={t.games[g.copy].name}
                  kind={t.games[g.copy].kind}
                  blurb={t.games[g.copy].blurb}
                  play={t.games.play}
                  cover={`${g.link.url}/cover.jpg`}
                  onPress={() => openGame(g.link)}
                />
              ))}
              {Array.from({ length: columns - row.length }, (_, k) => (
                <View key={`gap${k}`} style={styles.gap} />
              ))}
            </View>
          ))}
        </ScrollView>
      </ResponsiveContainer>
    </View>
  );
};

export default GamesScreen;

const styles = StyleSheet.create({
  root: { flex: ValueConstants.one },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  back: { width: controlSizes.iconBtn, height: controlSizes.iconBtn, borderRadius: radii.round, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: spacing.lg, gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.lg },
  gap: { flex: ValueConstants.one },
});
