import { act } from 'react-test-renderer';
import { FoldOrientation } from '@domain/display/fold-orientation';
import { FoldState } from '@domain/display/fold-state';
import type { WindowPosture } from '@domain/display/window-posture';
import type { WindowPostureInterface } from '@domain/display/window-posture-interface';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useWindowPosture } from '@presentation/base/responsive/fold/use-window-posture';

const posture = (state: WindowPosture['state']): WindowPosture => ({
  isSeparating: true, orientation: FoldOrientation.Vertical, state, hinge: { x: 400, y: 0, width: 0, height: 900 },
});

const sourceOf = (initial: WindowPosture | null) => {
  let listener: (next: WindowPosture | null) => void = () => undefined;
  let current = initial;
  const unsubscribe = jest.fn();
  const source: WindowPostureInterface = {
    current: () => current,
    subscribe: (next) => {
      listener = next;
      return unsubscribe;
    },
  };
  return { source, unsubscribe, emit: (next: WindowPosture | null) => { current = next; listener(next); } };
};

describe('useWindowPosture', () => {
  it('is no posture on a device with no source', () => {
    expect(renderHookIn(() => useWindowPosture(undefined)).current).toBeNull();
  });

  it('reads the posture on the first render, so a folded device never flashes the flat layout', () => {
    const { source } = sourceOf(posture(FoldState.HalfOpened));

    expect(renderHookIn(() => useWindowPosture(source)).current?.state).toBe(FoldState.HalfOpened);
  });

  it('follows the device as it folds and unfolds, and stops listening when unmounted', () => {
    const { source, emit, unsubscribe } = sourceOf(posture(FoldState.HalfOpened));
    const hook = renderHookIn(() => useWindowPosture(source));

    act(() => emit(null));
    expect(hook.current).toBeNull();
    act(() => emit(posture(FoldState.Flat)));
    expect(hook.current?.state).toBe(FoldState.Flat);
    hook.unmount();

    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('reads a replacement source at once, without waiting for it to emit', () => {
    const first = sourceOf(posture(FoldState.Flat));
    const second = sourceOf(posture(FoldState.HalfOpened));
    let chosen = first.source;
    const hook = renderHookIn(() => useWindowPosture(chosen));

    chosen = second.source;
    hook.rerender();

    expect(hook.current?.state).toBe(FoldState.HalfOpened);
  });

  it('is no posture when the source reports none yet', () => {
    const { source } = sourceOf(null);

    expect(renderHookIn(() => useWindowPosture(source)).current).toBeNull();
  });

  it('drops the posture when the source is taken away', () => {
    const { source } = sourceOf(posture(FoldState.HalfOpened));
    let chosen: WindowPostureInterface | undefined = source;
    const hook = renderHookIn(() => useWindowPosture(chosen));

    chosen = undefined;
    hook.rerender();

    expect(hook.current).toBeNull();
  });

  it('reads a replacement source that has no posture yet as none', () => {
    const first = sourceOf(posture(FoldState.Flat));
    const second = sourceOf(null);
    let chosen = first.source;
    const hook = renderHookIn(() => useWindowPosture(chosen));

    chosen = second.source;
    hook.rerender();

    expect(hook.current).toBeNull();
  });
});
