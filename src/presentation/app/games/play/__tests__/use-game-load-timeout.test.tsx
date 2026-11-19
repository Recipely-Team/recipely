import { act, create } from 'react-test-renderer';
import { useGameLoadTimeout } from '@presentation/app/games/play/hooks/use-game-load-timeout';

/**
 * Reported as: on dev web the player stayed on "Loading the game…" forever — the browser blocked
 * the game's frame (CSP), which fires no error, and nothing else ended the wait.
 */
describe('useGameLoadTimeout', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const Probe = ({ isWaiting, attempt, onTimeout }: { isWaiting: boolean; attempt: number; onTimeout: () => void }): null => {
    useGameLoadTimeout(isWaiting, attempt, 1000, onTimeout);
    return null;
  };

  it('gives up on a game that never says it is ready', () => {
    const onTimeout = jest.fn();
    act(() => {
      create(<Probe isWaiting attempt={0} onTimeout={onTimeout} />);
    });
    act(() => jest.advanceTimersByTime(999));
    expect(onTimeout).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(1));
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });

  it('does nothing once the game is ready, and restarts the clock on a retry', () => {
    const onTimeout = jest.fn();
    let r!: ReturnType<typeof create>;
    act(() => {
      r = create(<Probe isWaiting attempt={0} onTimeout={onTimeout} />);
    });
    act(() => r.update(<Probe isWaiting={false} attempt={0} onTimeout={onTimeout} />));
    act(() => jest.advanceTimersByTime(5000));
    expect(onTimeout).not.toHaveBeenCalled();
    act(() => r.update(<Probe isWaiting attempt={1} onTimeout={onTimeout} />));
    act(() => jest.advanceTimersByTime(1000));
    expect(onTimeout).toHaveBeenCalledTimes(1);
  });
});
