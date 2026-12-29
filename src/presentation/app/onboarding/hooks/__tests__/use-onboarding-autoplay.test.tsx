/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockIsWeb = false;
let mockReducedMotion = false;
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual<object>('@infrastructure/constants/platform'), isWeb: () => mockIsWeb }));
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual<typeof import('react-native-reanimated')>('react-native-reanimated');
  return { ...actual, __esModule: true, default: actual.default, useReducedMotion: () => mockReducedMotion };
});

import { AccessibilityInfo, Animated } from 'react-native';
import { act } from 'react-test-renderer';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useOnboardingAutoplay } from '@presentation/app/onboarding/hooks/use-onboarding-autoplay';

const SLIDE_MS = 6000;
type ScreenReaderListener = (isEnabled: boolean) => void;

type FillDone = (result: { finished: boolean }) => void;
interface Fill {
  readonly duration: number;
  readonly stop: jest.Mock;
  /** Reports the fill as completed (true) or interrupted (false), as the Animated driver would. */
  readonly end: (finished: boolean) => void;
}

describe('useOnboardingAutoplay', () => {
  // The jest driver completes Animated timings at once, so the fill is replaced by a handle the test ends itself.
  let fills: Fill[] = [];
  let listener: ScreenReaderListener | null = null;
  let removeListener: jest.Mock;

  beforeEach(() => {
    mockIsWeb = false;
    mockReducedMotion = false;
    listener = null;
    fills = [];
    jest.spyOn(Animated, 'timing').mockImplementation(((_value: unknown, config: { duration: number }) => {
      let done: FillDone = () => undefined;
      const stop = jest.fn();
      fills.push({ duration: config.duration, stop, end: (finished) => done({ finished }) });
      return { start: (callback: FillDone) => void (done = callback), stop };
    }) as unknown as typeof Animated.timing);
    removeListener = jest.fn();
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockClear().mockResolvedValue(false);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation(((_event: string, handler: ScreenReaderListener) => {
      listener = handler;
      return { remove: removeListener };
    }) as unknown as typeof AccessibilityInfo.addEventListener);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('advances to the next slide after six seconds, not before', async () => {
    const advance = jest.fn();
    renderHookIn(() => useOnboardingAutoplay(0, 3, advance));
    await act(async () => undefined);
    expect(fills.map((fill) => fill.duration)).toEqual([SLIDE_MS]);
    expect(advance).not.toHaveBeenCalled();
    act(() => fills[0]?.end(true));
    expect(advance).toHaveBeenCalledTimes(1);
  });

  it('runs on slides before the last one and stops on the last', async () => {
    const advance = jest.fn();
    const handle = renderHookIn(() => useOnboardingAutoplay(2, 3, advance));
    await act(async () => undefined);
    expect(handle.current.running).toBe(false);
    expect(fills).toHaveLength(0);
    expect(advance).not.toHaveBeenCalled();
  });

  it('does not advance when the fill was interrupted instead of finishing', async () => {
    const advance = jest.fn();
    renderHookIn(() => useOnboardingAutoplay(0, 3, advance));
    await act(async () => undefined);
    act(() => fills[0]?.end(false));
    expect(advance).not.toHaveBeenCalled();
  });

  it('stops for good after any user input, even if the slide index changes afterwards', async () => {
    const advance = jest.fn();
    let index = 0;
    const handle = renderHookIn(() => useOnboardingAutoplay(index, 4, advance));
    await act(async () => undefined);
    act(() => handle.current.stop());
    expect(handle.current.running).toBe(false);
    index = 1;
    handle.rerender();
    expect(fills[0]?.stop).toHaveBeenCalled();
    expect(fills).toHaveLength(1);
  });

  it('never runs with reduced motion on', async () => {
    mockReducedMotion = true;
    const advance = jest.fn();
    const handle = renderHookIn(() => useOnboardingAutoplay(0, 3, advance));
    await act(async () => undefined);
    expect(handle.current.running).toBe(false);
    expect(fills).toHaveLength(0);
    expect(advance).not.toHaveBeenCalled();
  });

  it('does not run when a screen reader is already on at launch', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
    const advance = jest.fn();
    const handle = renderHookIn(() => useOnboardingAutoplay(0, 3, advance));
    await act(async () => undefined);
    expect(handle.current.running).toBe(false);
    expect(fills.every((fill) => fill.stop.mock.calls.length > 0)).toBe(true);
    expect(advance).not.toHaveBeenCalled();
  });

  it('pauses when a screen reader is switched on mid-session and resumes when it is switched off', async () => {
    const advance = jest.fn();
    const handle = renderHookIn(() => useOnboardingAutoplay(0, 3, advance));
    await act(async () => undefined);
    act(() => listener?.(true));
    expect(handle.current.running).toBe(false);
    act(() => listener?.(false));
    expect(handle.current.running).toBe(true);
  });

  it('stops listening to the screen reader when the screen unmounts', async () => {
    const handle = renderHookIn(() => useOnboardingAutoplay(0, 3, jest.fn()));
    await act(async () => undefined);
    handle.unmount();
    expect(removeListener).toHaveBeenCalledTimes(1);
  });

  // react-native-web answers "screen reader on" unconditionally, which kept autoplay off for every web visitor.
  it('on the web it ignores the screen-reader probe and still autoplays', async () => {
    mockIsWeb = true;
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockClear().mockResolvedValue(true);
    const advance = jest.fn();
    const handle = renderHookIn(() => useOnboardingAutoplay(0, 3, advance));
    await act(async () => undefined);
    expect(handle.current.running).toBe(true);
    expect(AccessibilityInfo.isScreenReaderEnabled).not.toHaveBeenCalled();
    act(() => fills[0]?.end(true));
    expect(advance).toHaveBeenCalledTimes(1);
  });

  it('restarts the dot fill on a new slide so an old timer cannot advance twice', async () => {
    const advance = jest.fn();
    let index = 0;
    const handle = renderHookIn(() => useOnboardingAutoplay(index, 4, advance));
    await act(async () => undefined);
    index = 1;
    handle.rerender();
    expect(fills[0]?.stop).toHaveBeenCalled();
    expect(fills).toHaveLength(2);
    act(() => fills[1]?.end(true));
    expect(advance).toHaveBeenCalledTimes(1);
  });
});
