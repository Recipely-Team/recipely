import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useStore } from 'zustand';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DirectionalIcon } from '@presentation/base/widgets/direction/directional-icon';
import { ValueConstants } from '@core/constants';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontSizes, fontWeights, iconSizes, radii, spacing } from '@presentation/base/theme';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { ResponsiveContainer } from '@presentation/base/widgets/layout/responsive-container';
import { useAssistantScrollable } from '@presentation/base/hooks/assistant/actions/use-assistant-scrollable';
import { RoutePaths } from '@presentation/base/constants';
import { useTranslations } from '@presentation/i18n';
import type { GameCatalogItem } from '@domain/games/game-catalog-item';
import { GamesCatalogStatus } from '@application/games/games-catalog-status';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useOpenGame } from '@presentation/app/games/shared/use-open-game';
import { GameCardSkeleton } from '@presentation/app/games/items/game-card-skeleton';
import { GameCard } from '@presentation/app/games/items/game-card';
import { GamesMetrics as M } from '@presentation/app/games/model/games-metrics';

/**
 * The Games hub (Profile → Games, flag `games`): the chef's games as cards.
 *
 * @remarks
 * - **The list comes from the server** (the games catalogue), refreshed on every visit, so a new
 *   game appears in installed apps without a release. A failed refresh keeps the games in hand.
 * - **Composition only.** A card opens the game full screen inside the app (`useOpenGame`).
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
  const { gamesStore } = useStores();
  const catalog = useStore(gamesStore, (s) => s.catalog);
  const loadCatalog = useStore(gamesStore, (s) => s.loadCatalog);
  useFocusEffect(
    useCallback(() => {
      void loadCatalog();
    }, [loadCatalog]),
  );
  const games: readonly GameCatalogItem[] = catalog.status === GamesCatalogStatus.Loaded ? catalog.games : [];
  const columns = isExpanded ? M.columnsWide : ValueConstants.one;
  const rows: GameCatalogItem[][] = [];
  for (let i = ValueConstants.zero; i < games.length; i += columns) rows.push(games.slice(i, i + columns));
  const close = (): void => (router.canGoBack() ? router.back() : router.replace(RoutePaths.profile));

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ResponsiveContainer route="games" gutter={false} fill>
        <View style={styles.header}>
          <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t.games.back} style={[styles.back, { backgroundColor: colors.chipBackground }]}>
            <DirectionalIcon name="chevron-back" size={iconSizes.md} color={colors.text} />
          </Pressable>
          <ThemedText variant="headline" accessibilityRole="header">
            {t.games.title}
          </ThemedText>
        </View>
        <ScrollView {...scrollable} contentContainerStyle={[styles.body, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <SizedText size={fontSizes.small} color={colors.textSubtle}>
            {t.games.subtitle}
          </SizedText>
          {catalog.status === GamesCatalogStatus.Loading
            ? Array.from({ length: M.skeletonRows }, (_, r) => (
                <View key={`skeleton${r}`} style={styles.row} accessibilityElementsHidden>
                  {Array.from({ length: columns }, (__, k) => (
                    <GameCardSkeleton key={k} />
                  ))}
                </View>
              ))
            : null}
          {catalog.status === GamesCatalogStatus.Failed ? (
            <View style={styles.status} accessibilityLiveRegion="polite">
              <SizedText size={fontSizes.medium} color={colors.text} style={styles.center}>
                {t.games.offline}
              </SizedText>
              <Pressable onPress={() => void loadCatalog()} accessibilityRole="button" style={[styles.retry, { backgroundColor: colors.primary }]}>
                <SizedText size={fontSizes.medium} weight={fontWeights.bold} color={colors.primaryText}>
                  {t.games.retry}
                </SizedText>
              </Pressable>
            </View>
          ) : null}
          {catalog.status === GamesCatalogStatus.Loaded && games.length === ValueConstants.zero ? (
            <SizedText size={fontSizes.medium} color={colors.textSubtle} style={styles.center}>
              {t.games.empty}
            </SizedText>
          ) : null}
          {rows.map((row, r) => (
            <View key={r} style={styles.row}>
              {row.map((g) => (
                <GameCard key={g.id} name={g.name} kind={g.kind} blurb={g.blurb} play={t.games.play} cover={g.coverUrl} onPress={() => openGame(g.id)} />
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
  status: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  center: { textAlign: 'center' },
  retry: { minHeight: controlSizes.button, paddingHorizontal: spacing.xl, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center' },
});
