import { useEffect, useRef } from 'react';
import { hostMessage, parseGameMessage } from '@presentation/app/games/play/model/game-kit-message';
import type { GameFrameProps } from '@presentation/app/games/play/body/game-frame-props';

/**
 * The game inside the app on the web: an iframe on the game's own Cloudflare origin. Messages are
 * accepted only from that origin and only as Game Kit envelopes; the launch envelope goes back to
 * that origin alone. (The game allows framing only by Recipely's own origins.)
 */
export const GameFrame = ({ url, launch, reloadKey, onMessage, onLoadError }: GameFrameProps): React.JSX.Element => {
  const ref = useRef<HTMLIFrameElement>(null);
  const origin = new URL(url).origin;
  useEffect(() => {
    const listen = (e: MessageEvent): void => {
      if (e.origin !== origin) return;
      const m = parseGameMessage(e.data);
      if (m === null) return;
      if (m.type === 'ready') ref.current?.contentWindow?.postMessage(hostMessage('launch', { ...launch, sessionId: `${Date.now()}` }), origin);
      onMessage(m);
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, [origin, launch, onMessage]);
  return (
    <iframe
      key={reloadKey}
      ref={ref}
      src={url}
      title={origin}
      onError={onLoadError}
      allow="accelerometer; gyroscope; autoplay"
      style={{ border: 0, width: '100%', height: '100%', display: 'block' }}
    />
  );
};
