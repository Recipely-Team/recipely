import { useEffect, useRef } from 'react';
import { AppState, StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { ValueConstants } from '@core/constants';
import { hostMessage, parseGameMessage } from '@presentation/app/games/play/model/game-kit-message';
import type { GameFrameProps } from '@presentation/app/games/play/body/game-frame-props';

// react-native-webview 14 types props as `WebViewProps & P` with `P = undefined`,
// which collapses to `never`; `object` is the neutral extra-props type.
const GameWebView = WebView<object>;

/** Posts an envelope into the page the way a game's `message` listener receives it. */
const post = (msg: string): string => `window.postMessage(${JSON.stringify(msg)}, '*'); true;`;

/**
 * The game in a WebView (iOS, Android).
 *
 * @remarks
 * - **Locked to the game's origin.** Navigation anywhere else is refused, popups are off, and the
 *   page talks to the app only through Game Kit envelopes (`parseGameMessage`).
 * - **Storage is kept** (not incognito) so best scores and unlocked days survive between plays.
 * - **Pause on background:** leaving the app sends `pause`, so a timer never runs on unseen.
 */
export const GameFrame = ({ url, launch, reloadKey, onMessage, onLoadError }: GameFrameProps): React.JSX.Element => {
  const ref = useRef<InstanceType<typeof GameWebView>>(null);
  const origin = new URL(url).origin;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') ref.current?.injectJavaScript(post(hostMessage('pause')));
    });
    return () => sub.remove();
  }, []);
  const handle = (e: WebViewMessageEvent): void => {
    const m = parseGameMessage(e.nativeEvent.data);
    if (m === null) return;
    if (m.type === 'ready') ref.current?.injectJavaScript(post(hostMessage('launch', { ...launch, sessionId: `${Date.now()}` })));
    onMessage(m);
  };
  return (
    <GameWebView
      key={reloadKey}
      ref={ref}
      source={{ uri: url }}
      style={styles.web}
      originWhitelist={[origin]}
      onShouldStartLoadWithRequest={(r) => r.url.startsWith(origin)}
      setSupportMultipleWindows={false}
      javaScriptEnabled
      domStorageEnabled
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      bounces={false}
      scrollEnabled={false}
      overScrollMode="never"
      allowsBackForwardNavigationGestures={false}
      onMessage={handle}
      onError={onLoadError}
      onHttpError={onLoadError}
    />
  );
};

const styles = StyleSheet.create({
  web: { flex: ValueConstants.one, backgroundColor: 'transparent' },
});
