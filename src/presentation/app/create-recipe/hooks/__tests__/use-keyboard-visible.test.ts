/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPlatform = { isWeb: false, isIos: false };
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => mockPlatform.isWeb, isIos: () => mockPlatform.isIos }));

import { Keyboard } from 'react-native';
import { act } from 'react-test-renderer';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useKeyboardVisible } from '@presentation/app/create-recipe/hooks/use-keyboard-visible';

type Handler = () => void;

const spyOnKeyboard = () => {
  const handlers = new Map<string, Handler>();
  const remove = jest.fn();
  const spy = jest.spyOn(Keyboard, 'addListener').mockImplementation(((event: string, handler: Handler) => {
    handlers.set(event, handler);
    return { remove };
  }) as unknown as typeof Keyboard.addListener);
  return { handlers, remove, spy };
};

describe('useKeyboardVisible', () => {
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
    const { handlers } = spyOnKeyboard();
    const hook = renderHookIn(useKeyboardVisible);
    expect(hook.current).toBe(false);

    act(() => handlers.get(showEvent)?.());
    expect(hook.current).toBe(true);
    act(() => handlers.get(hideEvent)?.());

    expect(hook.current).toBe(false);
  });

  it('stops listening when the screen goes away', () => {
    const { remove } = spyOnKeyboard();
    const hook = renderHookIn(useKeyboardVisible);

    hook.unmount();

    expect(remove).toHaveBeenCalledTimes(2);
  });

  it('listens to nothing on the web, where there is no on-screen keyboard to follow', () => {
    mockPlatform.isWeb = true;
    const { spy } = spyOnKeyboard();

    const hook = renderHookIn(useKeyboardVisible);

    expect(spy).not.toHaveBeenCalled();
    expect(hook.current).toBe(false);
  });
});
