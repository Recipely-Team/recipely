import { useMemo } from 'react';
import { useStore } from 'zustand';
import { Stack, ThemeProvider, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { ShareIntentProvider } from 'expo-share-intent';
import { useInstagramShareImport } from '@presentation/navigation/use-instagram-share-import';
import { usePushNotificationTap } from '@presentation/base/hooks/notifications/use-push-notification-tap';
import { AppBootstrap } from '@presentation/bootstrap/app-bootstrap';
import { AppThemeProvider } from '@presentation/base/theme/context/theme-context';
import { PageTitle } from '@presentation/base/widgets/head/page-title';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { zIndices } from '@presentation/base/theme';
import { LayoutProvider } from '@presentation/base/responsive/layout-context';
import { resolveWindowPosture } from '@presentation/bootstrap/resolve-window-posture';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { WebShellStateProvider } from '@presentation/base/web-shell/web-shell-state';
import { ActiveTimersBar } from '@presentation/base/widgets/timers/active-timers-bar';
import { AssistantPill } from '@presentation/base/widgets/assistant/assistant-pill';
import { AssistantCollectionsHost } from '@presentation/base/widgets/assistant/assistant-collections-host';
import { ToastHost } from '@presentation/base/feedback/toast-host';
import { NotificationBannerHost } from '@presentation/base/widgets/notifications/banner/notification-banner-host';
import { SaveToSheet } from '@presentation/base/widgets/collections/save-to-sheet';
import { SplashOverlay } from '@presentation/base/widgets/loading/splash-overlay';
import { AppUpdateHost } from '@presentation/base/widgets/app-update/app-update-host';
import { LaunchCampaignHost } from '@presentation/base/widgets/launch-campaign/launch-campaign-host';
import { LayoutDirection } from '@presentation/base/widgets/direction/layout-direction';
import { useIsRightToLeft } from '@presentation/i18n/use-is-right-to-left';
import { useDocumentLanguage } from '@presentation/base/widgets/direction/use-document-language';
import { WebHeader } from '@presentation/base/widgets/web-header/web-header';
import { RootTabBar } from '@presentation/base/widgets/navigation/root-tab-bar';
import { AlarmScreen } from '@presentation/navigation/alarm-screen';
import { useLostPhotoRecovery } from '@presentation/navigation/photo-pick/use-lost-photo-recovery';
import { useAuthGuard } from '@presentation/navigation/use-auth-guard';
import { navigationTheme } from '@presentation/navigation/navigation-theme';
import { useWindowBackground } from '@presentation/navigation/use-window-background';
import { useIconFonts } from '@presentation/navigation/use-icon-fonts';
import { alarmStore } from '@application/timers/alarm-store';
import { Numbers } from '@shared-kernel/core';
import { usePortraitByDefault } from '@presentation/base/hooks/lifecycle/use-portrait-by-default';
import { RoutePaths } from '@presentation/base/constants';
import { AiLimitDialog } from '@presentation/base/widgets/dialogs/ai-limit-dialog';

/**
 * Full-screen overlay for the alarm at the head of the queue.
 *
 * Alarms are dismissed one at a time: when two timers finish together,
 * dismissing the first hands the screen to the second instead of leaving it
 * ringing with no way to reach it. `key` matters — it remounts `AlarmScreen`
 * for the next alarm so its tone and haptics start again rather than carrying
 * over the dismissed one's.
 */
const AlarmOverlay = (): React.JSX.Element | null => {
  const alarm = useStore(alarmStore, (s) => s.alarms[Numbers.zero]);
  if (alarm === undefined) return null;
  return (
    // zIndex must exceed ActiveTimersBar (100) so the alarm sits on top.
    <View style={[StyleSheet.absoluteFill, { zIndex: zIndices.alarmOverlay }]}>
      <AlarmScreen key={alarm.timerId} timerId={alarm.timerId} recipeName={alarm.recipeName} />
    </View>
  );
};

/**
 * Screens that own their own split-pane chrome (the auth flow plus the index
 * splash) and must NOT show the sticky WebHeader. Deliberately its own set —
 * NOT the auth guard's PUBLIC_PATHS: "reachable without a session" and
 * "renders without the header" are different concerns, and reusing the guard
 * set made the header vanish from /recipes when guest browsing made that
 * route public.
 */
const HEADERLESS_PATHS = new Set<string>([
  RoutePaths.root,
  RoutePaths.onboarding,
  RoutePaths.login,
  RoutePaths.register,
  RoutePaths.verifyCode,
  RoutePaths.forgotPassword,
  RoutePaths.resetPassword,
  RoutePaths.gamePlayPath,
]);

/**
 * Decides whether the sticky WebHeader should render. Auth screens own their
 * own split-pane chrome and skip the header. Everything else uses it as soon
 * as the LayoutProvider switches into the web shell breakpoint.
 */
const useShouldRenderWebHeader = (): boolean => {
  const { hasTopNavigation } = useLayout();
  const pathname = usePathname();
  if (!hasTopNavigation) return false;
  return !HEADERLESS_PATHS.has(pathname);
};

const WebShellChrome = (): React.JSX.Element | null => {
  const shouldShow = useShouldRenderWebHeader();
  if (!shouldShow) return null;
  return <WebHeader />;
};

/**
 * The three bottom-tab destinations swap instantly. `animation: 'none'` also
 * covers the way back to them, which is what keeps a tab press from reading as
 * a push in one direction and a pop in the other.
 */
const TAB_SCREEN_OPTIONS = { headerShown: false, animation: 'none' } as const;

/**
 * The app-wide effects that listen to navigation: the auth guard, share
 * imports, notification taps, a photo pick Android interrupted, the window background.
 *
 * @remarks
 * - **A sibling that renders nothing, on purpose.** `useAuthGuard` reads
 *   `usePathname()` and `useGlobalSearchParams()`, so it re-renders on every
 *   navigation and every URL parameter change anywhere in the app. Called from
 *   `RootStack`, each of those re-rendered the Stack with a fresh
 *   `screenOptions`, and with it every screen the Stack keeps mounted. Here a
 *   re-render costs nothing, because there is nothing under it.
 */
const RootEffects = (): null => {
  const { colors } = useTheme();
  useAuthGuard();
  useInstagramShareImport();
  usePushNotificationTap();
  useLostPhotoRecovery();
  usePortraitByDefault();
  useWindowBackground(colors.background);
  useDocumentLanguage();
  return null;
};

const RootStack = (): React.JSX.Element => {
  const { scheme, colors } = useTheme();
  const isRightToLeft = useIsRightToLeft();

  const reactNavTheme = useMemo(() => navigationTheme(scheme, colors), [scheme, colors]);
  // Stable unless the theme changes: a new object here re-derives every screen's options.
  const screenOptions = useMemo(
    () => ({
      headerStyle: { backgroundColor: colors.background },
      headerTintColor: colors.text,
      headerShadowVisible: false,
      // contentStyle paints the scene before a screen's first frame.
      contentStyle: { backgroundColor: colors.background },
    }),
    [colors.background, colors.text],
  );

  return (
    <ThemeProvider value={reactNavTheme}>
      {/* The tab bar is a sibling of the Stack and unmounts the moment the
          route becomes a tab-less one, while the stack transition is still
          running. Without a painted container the strip it vacated shows
          whatever is behind the app for the length of that animation —
          black on Android. `useWindowBackground` is the floor under this. */}
      <LayoutDirection isRightToLeft={isRightToLeft} style={[styles.root, { backgroundColor: colors.background }]}>
      {/* BEFORE the Stack, and that is the whole of it. helmet resolves a
          title by taking the LAST instance pushed, and instances are pushed
          during render — so a screen inside the Stack renders first and the
          root would overwrite its title with the site default. Rendered here,
          the root is the fallback every page starts from and any screen that
          names itself wins. */}
      <PageTitle />
      <WebShellChrome />
      <Stack screenOptions={screenOptions}>
        {/* Folder pages register on the parent navigator under their full
            relative name (`<segment>/index`) — a bare `<segment>` here would
            not match any route, so its options (headerShown:false) would be
            silently dropped and the default stack header would appear.

            TAB_SCREEN_OPTIONS on the three tab destinations: a tab bar is a
            switch between peers, not a journey into a detail, so sliding one
            tab in over another borrowed a gesture that says "deeper". The
            screens that ARE pushed on top of a tab (a recipe, the editor, the
            auth flow) keep the stack animation. */}
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding/index" options={{ headerShown: false }} />
        <Stack.Screen name="login/index" options={{ headerShown: false }} />
        <Stack.Screen name="register/index" options={{ headerShown: false }} />
        <Stack.Screen name="verify-code/index" options={{ headerShown: false }} />
        <Stack.Screen name="recipes/index" options={TAB_SCREEN_OPTIONS} />
        <Stack.Screen name="recipes/[recipeId]/index" options={{ headerShown: false }} />
        <Stack.Screen name="recipes/[recipeId]/cook/index" options={{ headerShown: false }} />
        <Stack.Screen name="creators/index" options={{ headerShown: false }} />
        <Stack.Screen name="creators/[userId]/index" options={{ headerShown: false }} />
        <Stack.Screen name="my-recipes/index" options={TAB_SCREEN_OPTIONS} />
        <Stack.Screen name="diary/index" options={TAB_SCREEN_OPTIONS} />
        <Stack.Screen name="diary/calendar/index" options={{ headerShown: false }} />
        <Stack.Screen name="create-recipe/index" options={{ headerShown: false }} />
        <Stack.Screen name="import-recipe/index" options={{ headerShown: false }} />
        <Stack.Screen name="fridge/index" options={{ headerShown: false }} />
        <Stack.Screen name="settings/index" options={{ headerShown: false }} />
        <Stack.Screen name="premium/index" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="chef/index" options={{ headerShown: false }} />
        <Stack.Screen name="games/index" options={{ headerShown: false }} />
        <Stack.Screen name="games/play/index" options={{ headerShown: false, gestureEnabled: false, animation: 'none' }} />
        <Stack.Screen name="forgot-password/index" options={{ headerShown: false }} />
        <Stack.Screen name="reset-password/index" options={{ headerShown: false }} />
        <Stack.Screen name="ai-generate/index" options={{ headerShown: false }} />
        <Stack.Screen name="notifications/index" options={{ headerShown: false }} />
        <Stack.Screen name="profile/index" options={TAB_SCREEN_OPTIONS} />
        <Stack.Screen name="edit-profile/index" options={{ headerShown: false }} />
        <Stack.Screen name="automations/index" options={{ headerShown: false }} />
        <Stack.Screen name="automations/edit/index" options={{ headerShown: false }} />
        <Stack.Screen name="automations/activity/index" options={{ headerShown: false }} />
        <Stack.Screen name="automations/stats/index" options={{ headerShown: false }} />
        <Stack.Screen name="instagram-connected/index" options={{ headerShown: false }} />
        <Stack.Screen name="shopping-list/index" options={{ headerShown: false }} />
        <Stack.Screen name="blocked/index" options={{ headerShown: false }} />
        <Stack.Screen name="diet/index" options={{ headerShown: false }} />
        <Stack.Screen name="household/index" options={{ headerShown: false }} />
        <Stack.Screen name="collections/index" options={{ headerShown: false }} />
      </Stack>
      <RootTabBar />
      <ActiveTimersBar />
      <AssistantPill />
      <AssistantCollectionsHost />
      <SaveToSheet />
      <ToastHost />
      <NotificationBannerHost />
      <AlarmOverlay />
      <AiLimitDialog />
      <LaunchCampaignHost />
      <SplashOverlay />
      <AppUpdateHost />
      <StatusBar style="auto" />
      </LayoutDirection>
    </ThemeProvider>
  );
};

const styles = StyleSheet.create({
  root: { flex: Numbers.one },
});

export const RootLayout = (): React.JSX.Element => {
  useIconFonts();
  return (
    <ShareIntentProvider>
      <AppThemeProvider>
        <LayoutProvider postureSource={resolveWindowPosture()}>
          <WebShellStateProvider>
            <AppBootstrap>
              <RootEffects />
              <RootStack />
            </AppBootstrap>
          </WebShellStateProvider>
        </LayoutProvider>
      </AppThemeProvider>
    </ShareIntentProvider>
  );
};

export default RootLayout;
