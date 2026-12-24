import { Animated, PanResponder, type GestureResponderEvent, type PanResponderGestureState, type PanResponderCallbacks } from 'react-native';
import { act } from 'react-test-renderer';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useDragToDismiss } from '@presentation/base/hooks/interaction/use-drag-to-dismiss';

const EVENT = {} as GestureResponderEvent;
const readValue = (value: Animated.Value): number => (value as unknown as { _value: number })._value;
const gesture = (dy: number, vy = 0, dx = 0): PanResponderGestureState => ({ dy, vy, dx }) as PanResponderGestureState;

const mount = (isVisible = true) => {
  let callbacks: PanResponderCallbacks = {};
  jest.spyOn(PanResponder, 'create').mockImplementation(((config: PanResponderCallbacks) => {
    callbacks = config;
    return { panHandlers: {} };
  }) as unknown as typeof PanResponder.create);
  const timing = jest.spyOn(Animated, 'timing').mockImplementation((() => ({ start: jest.fn() })) as unknown as typeof Animated.timing);
  const onClose = jest.fn();
  const hook = renderHookIn(() => useDragToDismiss(onClose, isVisible));
  const drag = <K extends keyof PanResponderCallbacks>(name: K) => (...args: Parameters<NonNullable<PanResponderCallbacks[K]>>) =>
    act(() => void (callbacks[name] as (...a: unknown[]) => unknown)(...args));
  return { hook, onClose, timing, callbacks: () => callbacks, drag };
};

describe('useDragToDismiss', () => {
  afterEach(() => jest.restoreAllMocks());

  it('follows a finger dragging down, and never moves above the resting place', () => {
    const { hook, drag } = mount();

    drag('onPanResponderMove')(EVENT, gesture(60));
    expect((hook.current.translateY as unknown as { _value: number })._value).toBe(60);
    drag('onPanResponderMove')(EVENT, gesture(-40));

    expect((hook.current.translateY as unknown as { _value: number })._value).toBe(0);
  });

  it('closes when released past the distance, or fast enough', () => {
    const far = mount();
    far.drag('onPanResponderRelease')(EVENT, gesture(120));
    const fast = mount();
    fast.drag('onPanResponderRelease')(EVENT, gesture(50, 1.2));

    expect(far.onClose).toHaveBeenCalledTimes(1);
    expect(fast.onClose).toHaveBeenCalledTimes(1);
  });

  it('snaps back, without closing, when a short slow drag is released', () => {
    const { onClose, timing, drag } = mount();

    drag('onPanResponderRelease')(EVENT, gesture(40, 0.1, 30));

    expect(onClose).not.toHaveBeenCalled();
    expect(timing).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ toValue: 0, useNativeDriver: false }));
  });

  it('snaps back when the system takes the gesture away', () => {
    const { onClose, timing, drag } = mount();

    drag('onPanResponderTerminate')(EVENT, gesture(40));

    expect(onClose).not.toHaveBeenCalled();
    expect(timing).toHaveBeenCalledTimes(1);
  });

  it('takes over a running snap-back when the finger lands again', () => {
    const { hook, drag } = mount();
    const stop = jest.spyOn(hook.current.translateY, 'stopAnimation');

    drag('onPanResponderGrant')(EVENT, gesture(0));

    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('claims the touch so the sheet can be dragged from anywhere', () => {
    const { callbacks } = mount();

    expect(callbacks().onStartShouldSetPanResponder?.(EVENT, gesture(0))).toBe(true);
  });

  it('starts from the resting place each time the sheet is shown again', () => {
    let isVisible = true;
    jest.spyOn(Animated, 'timing').mockImplementation((() => ({ start: jest.fn() })) as unknown as typeof Animated.timing);
    const hook = renderHookIn(() => useDragToDismiss(jest.fn(), isVisible));
    act(() => hook.current.translateY.setValue(80));
    isVisible = false;
    hook.rerender();
    expect(readValue(hook.current.translateY)).toBe(80);

    isVisible = true;
    hook.rerender();

    expect(readValue(hook.current.translateY)).toBe(0);
  });
});
