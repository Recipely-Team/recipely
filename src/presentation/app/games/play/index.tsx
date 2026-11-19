import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ValueConstants } from '@core/constants';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { RoutePaths } from '@presentation/base/constants';
import { useTranslations, useLocale } from '@presentation/i18n';
import { useChefLook } from '@presentation/base/hooks/chef/use-chef-look';
import { GameEntries } from '@presentation/app/games/shared/game-entries';
import { GameFrame } from '@presentation/app/games/play/body/game-frame';
import type { GameToHost } from '@presentation/app/games/play/model/game-to-host';
import { useGameOrientation } from '@presentation/app/games/play/hooks/use-game-orientation';
import { useGameLaunchUrl } from '@presentation/app/games/play/hooks/use-game-launch-url';

/**
 * One game, full screen (Games hub → Play).
 *
 * @remarks
 * - **Composition only.** The game opens at its own origin with a Recipely game token (signed in)
 *   and the device's guest id in the fragment (`useGameLaunchUrl`); the game's server reads the
 *   player from Recipely. The frame is a WebView on phones and an iframe on the web; Game Kit v1
 *   carries `ready` → `launch` (locale, sound), `exit` and `haptic`.
 * - **Orientation:** landscape games turn the phone (`useGameOrientation`), portrait ones don't.
 * - **Always closable:** a close button sits over the game in the safe area.
 */
export const GamePlayScreen = (): React.JSX.Element => {
  const t = useTranslations();
  const locale = useLocale();
  const colors = useTheme().colors;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const look = useChefLook();
  const { game } = useLocalSearchParams<{ game?: string }>();
  const [first] = GameEntries;
  const entry = GameEntries.find((e) => e.link.id === game) ?? first;
  const [reloadKey, setReloadKey] = useState(ValueConstants.zero);
  const [phase, setPhase] = useState<'loading' | 'playing' | 'failed'>('loading');
  useGameOrientation(entry.link.orientation);
  const launchUrl = useGameLaunchUrl(entry.link.id, entry.link.url);
  const close = (): void => (router.canGoBack() ? router.back() : router.replace(RoutePaths.games));
  const launch = { kitVersion: 1, gameId: entry.link.id, locale, chef: look, settings: { sound: true, haptics: true } };
  const onMessage = (m: GameToHost): void => {
    if (m.type === 'ready') setPhase('playing');
    else if (m.type === 'exit') close();
    else if (m.type === 'haptic') {
      void (m.pattern === 'success'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : m.pattern === 'fail'
          ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
          : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      ).catch(() => undefined);
    }
  };
  const retry = (): void => {
    setPhase('loading');
    setReloadKey((k) => k + ValueConstants.one);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar hidden />
      {launchUrl !== null ? <GameFrame url={launchUrl} launch={launch} reloadKey={reloadKey} onMessage={onMessage} onLoadError={() => setPhase('failed')} /> : null}
      {phase !== 'playing' ? (
        <View style={[styles.cover, { backgroundColor: colors.background }]} accessibilityLiveRegion="polite">
          {phase === 'loading' ? (
            <>
              <ActivityIndicator color={colors.primary} />
              <SizedText size={fontSizes.medium} color={colors.textSubtle}>
                {t.games.loading}
              </SizedText>
            </>
          ) : (
            <>
              <SizedText size={fontSizes.medium} color={colors.text} style={styles.center}>
                {t.games.offline}
              </SizedText>
              <Pressable onPress={retry} accessibilityRole="button" style={[styles.retry, { backgroundColor: colors.primary }]}>
                <SizedText size={fontSizes.medium} weight={fontWeights.bold} color={colors.primaryText}>
                  {t.games.retry}
                </SizedText>
              </Pressable>
            </>
          )}
        </View>
      ) : null}
      <Pressable
        onPress={close}
        accessibilityRole="button"
        accessibilityLabel={t.games.close}
        style={[styles.close, { top: insets.top + spacing.sm, left: insets.left + spacing.sm, backgroundColor: colors.cardBackground }]}
      >
        <Ionicons name="close" size={iconSizes.md} color={colors.text} />
      </Pressable>
    </View>
  );
};

export default GamePlayScreen;

const styles = StyleSheet.create({
  root: { flex: ValueConstants.one },
  cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl },
  center: { textAlign: 'center' },
  retry: { minHeight: controlSizes.button, paddingHorizontal: spacing.xl, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center' },
  close: { position: 'absolute', width: controlSizes.iconBtn, height: controlSizes.iconBtn, borderRadius: radii.round, alignItems: 'center', justifyContent: 'center', opacity: opacities.pressedFaint },
});
