import { useEffect } from 'react';
import type { GameFrameProps } from '@presentation/app/games/play/body/game-frame-props';

/**
 * Web: games do not run inside the Recipely site (they refuse to be framed). Reaching the play
 * route in a browser opens the game on its own origin in a new tab and closes this screen.
 */
export const GameFrame = ({ url, onMessage }: GameFrameProps): null => {
  useEffect(() => {
    window.open(url, '_blank', 'noopener,noreferrer');
    onMessage({ type: 'exit' });
  }, [url, onMessage]);
  return null;
};
