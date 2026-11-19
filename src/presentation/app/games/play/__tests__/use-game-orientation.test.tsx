import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, create } from 'react-test-renderer';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useGameOrientation } from '@presentation/app/games/play/hooks/use-game-orientation';
import { GamesMetrics as M } from '@presentation/app/games/model/games-metrics';

jest.mock('expo-screen-orientation', () => ({
  lockAsync: jest.fn(() => Promise.resolve()),
  OrientationLock: { LANDSCAPE: 'landscape', PORTRAIT_UP: 'portrait-up' },
}));
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => false }));

/**
 * Reported on iOS: "I open the game twice — the first time it goes back, the second time it
 * opens". The player turned the screen while it was still being presented, and iOS dropped it.
 */
describe('useGameOrientation', () => {
  const lockAsync = ScreenOrientation.lockAsync as jest.Mock;
  beforeEach(() => {
    jest.useFakeTimers();
    lockAsync.mockClear();
  });
  afterEach(() => jest.useRealTimers());

  const Probe = ({ orientation }: { orientation: 'landscape' | 'portrait' }): null => {
    useGameOrientation(orientation);
    return null;
  };

  it('turns to landscape only once the player is on screen, never while it appears', () => {
    act(() => {
      create(<Probe orientation="landscape" />);
    });
    expect(lockAsync).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(M.orientationDelayMs));
    expect(lockAsync).toHaveBeenCalledWith('landscape');
  });

  it('never turns a game closed before the turn, and always comes back to portrait', () => {
    let r!: ReturnType<typeof create>;
    act(() => {
      r = create(<Probe orientation="landscape" />);
    });
    act(() => r.unmount());
    act(() => jest.advanceTimersByTime(M.orientationDelayMs * 2));
    expect(lockAsync.mock.calls).toEqual([['portrait-up']]);
  });

  it('leaves a portrait game alone', () => {
    act(() => {
      create(<Probe orientation="portrait" />);
    });
    act(() => jest.advanceTimersByTime(M.orientationDelayMs));
    expect(lockAsync).not.toHaveBeenCalled();
  });

  it('presents the player without a push animation', () => {
    const layout = readFileSync(join(__dirname, '../../../_layout.tsx'), 'utf8');
    expect(layout).toMatch(/name="games\/play\/index" options=\{\{[^}]*animation: 'none'/);
  });
});
