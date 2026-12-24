/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPlatform = { isWeb: false, isIos: false };
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => mockPlatform.isWeb, isIos: () => mockPlatform.isIos }));

import { Dimensions, Keyboard, type KeyboardEvent } from 'react-native';
import { act } from 'react-test-renderer';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useKeyboardHeight } from '@presentation/base/hooks/interaction/use-keyboard-height';

const WINDOW_HEIGHT = 800;
const keyboardAt = (screenY: number, height: number): KeyboardEvent => ({ endCoordinates: { screenY, height } }) as KeyboardEvent;

const mount = () => {
  const handlers = new Map<string, (event: KeyboardEvent) => void>();
  const remove = jest.fn();
  const spy = jest.spyOn(Keyboard, 'addListener').mockImplementation(((event: string, handler: (e: KeyboardEvent) => void) => {
    handlers.set(event, handler);
    return { remove };
  }) as unknown as typeof Keyboard.addListener);
  jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 400, height: WINDOW_HEIGHT, scale: 1, fontScale: 1 });
  const hook = renderHookIn(useKeyboardHeight);
  return { hook, handlers, remove, spy };
};

describe('useKeyboardHeight', () => {
  afterEach(() => jest.restoreAllMocks());
  beforeEach(() => {
    mockPlatform.isWeb = false;
    mockPlatform.isIos = false;
  });

  it.each([
    ['Android', false, 'keyboardDidShow', 'keyboardDidHide'],
    ['iOS', true, 'keyboardWillShow', 'keyboardWillHide'],
  ])('follows the keyboard on %s with the events that platform fires', (_name, isIos, showEvent, hideEvent) => {
    mockPlatform.isIos = isIos;
    const { hook, handlers } = mount();

    act(() => handlers.get(showEvent)?.(keyboardAt(500, 300)));
    expect(hook.current).toBe(300);
    act(() => handlers.get(hideEvent)?.(keyboardAt(0, 0)));

    expect(hook.current).toBe(0);
  });

  it('counts how far the keyboard really covers the screen when it reports a shorter height than that', () => {
    const { hook, handlers } = mount();

    act(() => handlers.get('keyboardDidShow')?.(keyboardAt(450, 300)));

    expect(hook.current).toBe(WINDOW_HEIGHT - 450);
  });

  it('uses the reported height when the keyboard sits below the visible window', () => {
    const { hook, handlers } = mount();

    act(() => handlers.get('keyboardDidShow')?.(keyboardAt(WINDOW_HEIGHT + 40, 260)));

    expect(hook.current).toBe(260);
  });

  it('listens to nothing on the web, and stops listening when the screen goes away', () => {
    mockPlatform.isWeb = true;
    expect(mount().spy).not.toHaveBeenCalled();
    jest.restoreAllMocks();
    mockPlatform.isWeb = false;

    const { hook, remove } = mount();
    hook.unmount();

    expect(remove).toHaveBeenCalledTimes(2);
  });
});
