/**
 * Closing the refine assistant. With the keyboard down it collapses at once; with the keyboard up
 * it waits for the keyboard to hide (so two layout animations do not fight), gives up waiting
 * after a moment, and never collapses after the dock is gone.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
const mockKeyboard = { isVisible: false };
jest.mock('@presentation/app/create-recipe/hooks/use-keyboard-visible', () => ({ useKeyboardVisible: () => mockKeyboard.isVisible }));

import { act } from 'react-test-renderer';
import { Keyboard } from 'react-native';
import { RefineDock } from '@presentation/app/create-recipe/body/refine-dock';
import { pressByLabel, renderComponent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const noop = (): void => undefined;

const mount = () => {
  const onCollapse = jest.fn();
  const view = renderComponent(
    <RefineDock
      chatHistory={[{ role: 'user', content: 'make it vegan' }]}
      chatInput=""
      onChangeChatInput={noop}
      expanded
      onExpand={noop}
      onCollapse={onCollapse}
      refining={false}
      canRegenerate
      onRegenerate={noop}
      onSubmit={noop}
      proposal={null}
      onAcceptProposal={noop}
      onRejectProposal={noop}
      bottomInset={34}
    />,
  );
  return { onCollapse, ...view };
};

/** Listens like the platform would, handing the test the handler for `keyboardDidHide`. */
const spyOnKeyboard = () => {
  const handlers: Record<string, (() => void) | undefined> = {};
  const remove = jest.fn();
  jest.spyOn(Keyboard, 'addListener').mockImplementation((event, handler) => {
    handlers[event] = handler as () => void;
    // A removed listener is never called again, as on the platform.
    return {
      remove: () => {
        remove();
        handlers[event] = undefined;
      },
    };
  });
  const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => undefined);
  return { handlers, remove, dismiss };
};

describe('RefineDock closing the assistant', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockKeyboard.isVisible = false;
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('collapses at once when the keyboard is down', () => {
    const { dismiss } = spyOnKeyboard();
    const { root, onCollapse } = mount();

    pressByLabel(root, t().createRecipe.closeAssistant);

    expect(onCollapse).toHaveBeenCalledTimes(1);
    expect(dismiss).not.toHaveBeenCalled();
  });

  it('hides the keyboard first and collapses once it is gone', () => {
    mockKeyboard.isVisible = true;
    const { handlers, remove, dismiss } = spyOnKeyboard();
    const { root, onCollapse } = mount();

    pressByLabel(root, t().createRecipe.closeAssistant);
    expect(dismiss).toHaveBeenCalledTimes(1);
    expect(onCollapse).not.toHaveBeenCalled();

    act(() => handlers['keyboardDidHide']?.());

    expect(onCollapse).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalled();
  });

  it('collapses anyway when the keyboard never reports being hidden', () => {
    mockKeyboard.isVisible = true;
    spyOnKeyboard();
    const { root, onCollapse } = mount();

    pressByLabel(root, t().createRecipe.closeAssistant);
    expect(onCollapse).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(400));

    expect(onCollapse).toHaveBeenCalledTimes(1);
  });

  it('collapses once, not twice, when the keyboard hides and the timer later fires', () => {
    mockKeyboard.isVisible = true;
    const { handlers } = spyOnKeyboard();
    const { root, onCollapse } = mount();

    pressByLabel(root, t().createRecipe.closeAssistant);
    act(() => handlers['keyboardDidHide']?.());
    act(() => jest.advanceTimersByTime(1000));

    expect(onCollapse).toHaveBeenCalledTimes(1);
  });

  it('does not collapse a dock that has been taken away while it waited for the keyboard', () => {
    mockKeyboard.isVisible = true;
    const { handlers, remove } = spyOnKeyboard();
    const { root, onCollapse, renderer } = mount();

    pressByLabel(root, t().createRecipe.closeAssistant);
    act(() => renderer.unmount());
    act(() => handlers['keyboardDidHide']?.());
    act(() => jest.advanceTimersByTime(1000));

    expect(onCollapse).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalled();
  });
});
