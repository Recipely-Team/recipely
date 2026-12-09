import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, create } from 'react-test-renderer';
import { Dimensions } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useGameOrientation } from '@presentation/app/games/play/hooks/use-game-orientation';
import { GamesMetrics as M } from '@presentation/app/games/model/games-metrics';

jest.mock('expo-screen-orientation', () => ({
  lockAsync: jest.fn(() => Promise.resolve()),
  unlockAsync: jest.fn(() => Promise.resolve()),
  OrientationLock: { LANDSCAPE: 'landscape', PORTRAIT_UP: 'portrait-up' },
}));
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => false }));

/**
 * Reported on iOS: "I open the game twice — the first time it goes back, the second time it
 * opens". The player turned the screen while it was still being presented, and iOS dropped it.
 */
describe('useGameOrientation', () => {
  const lockAsync = ScreenOrientation.lockAsync as jest.Mock;
  const unlockAsync = ScreenOrientation.unlockAsync as jest.Mock;
  const onScreen = (width: number, height: number): void => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({ width, height, scale: 3, fontScale: 1 });
  };
  beforeEach(() => {
    jest.useFakeTimers();
    lockAsync.mockClear();
    unlockAsync.mockClear();
    onScreen(390, 844);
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

  // A tablet is never held upright: closing a game hands it back its free rotation.
  it('lets a tablet turn freely again when the game closes', () => {
    onScreen(800, 1280);
    let r!: ReturnType<typeof create>;
    act(() => {
      r = create(<Probe orientation="landscape" />);
    });
    act(() => jest.advanceTimersByTime(M.orientationDelayMs));
    act(() => r.unmount());
    expect(lockAsync.mock.calls).toEqual([['landscape']]);
    expect(unlockAsync).toHaveBeenCalledTimes(1);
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
