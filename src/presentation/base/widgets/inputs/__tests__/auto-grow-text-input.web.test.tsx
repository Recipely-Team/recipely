/**
 * @jest-environment jsdom
 */
/**
 * Long recipe steps looked broken: a textarea keeps its box and scrolls. The web field measures
 * the content itself — collapse, read the natural height, apply it plus the border — so it grows
 * while typing and shrinks back after a delete.
 *
 * Rendered through react-dom because the behaviour IS the DOM node's inline height. jsdom does not
 * lay anything out, so `scrollHeight` is supplied per test, the way a browser would report it.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
// eslint-disable-next-line @typescript-eslint/no-require-imports -- a jest.mock factory is hoisted above imports and can only require
jest.mock('react-native', () => require('react-native-web'));
// The assistant's screen registry reads navigation, which react-native-web cannot load here.
jest.mock('@presentation/base/hooks/assistant/screen/use-input-screen-text', () => ({ useInputScreenText: () => undefined }));
// The real field, unless a test asks for a host that is not a textarea.
const mockHost = { isTextarea: true };
jest.mock('@presentation/base/widgets/inputs/readable-text-input', () => ({
  ReadableTextInput: (props: { ref: (node: HTMLElement | null) => void }) => {
    const { TextInput } = jest.requireActual<{ TextInput: React.ComponentType<object> }>('react-native-web');
    return mockHost.isTextarea ? <TextInput {...(props as object)} /> : <div ref={props.ref} data-testid="not-a-textarea" />;
  },
}));

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { AutoGrowTextInput } from '@presentation/base/widgets/inputs/auto-grow-text-input.web';

const MIN_HEIGHT = 44;

/** What the browser would answer for the textarea's content height. */
const contentHeight = { current: 100 };

const textareaOf = (container: HTMLElement): HTMLTextAreaElement => {
  const node = container.querySelector('textarea');
  if (node === null) throw new Error('the field rendered no textarea');
  return node;
};

describe('AutoGrowTextInput (web)', () => {
  let container: HTMLElement;
  let root: Root;

  const render = async (props: { value: string; onChangeText?: (text: string) => void }): Promise<void> => {
    await act(async () => {
      root.render(<AutoGrowTextInput minHeight={MIN_HEIGHT} {...props} />);
    });
  };

  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    mockHost.isTextarea = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    contentHeight.current = 100;
    jest.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockImplementation(() => contentHeight.current);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    jest.restoreAllMocks();
  });

  it('is a multi-line textarea sized to its content on first render', async () => {
    await render({ value: 'one line' });

    expect(textareaOf(container).style.height).toBe('100px');
  });

  it('adds the border the content height leaves out, because the box is border-box', async () => {
    jest.spyOn(window, 'getComputedStyle').mockReturnValue({ borderTopWidth: '1px', borderBottomWidth: '2px' } as CSSStyleDeclaration);

    await render({ value: 'x' });

    expect(textareaOf(container).style.height).toBe('103px');
  });

  it('uses the content height alone when the browser reports no border width', async () => {
    jest.spyOn(window, 'getComputedStyle').mockReturnValue({ borderTopWidth: '', borderBottomWidth: '' } as CSSStyleDeclaration);

    await render({ value: 'x' });

    expect(textareaOf(container).style.height).toBe('100px');
  });

  it('grows when the value gets longer', async () => {
    await render({ value: 'short' });
    contentHeight.current = 260;

    await render({ value: 'a much longer step that wraps over several lines' });

    expect(textareaOf(container).style.height).toBe('260px');
  });

  it('shrinks back after text is deleted instead of staying grown', async () => {
    contentHeight.current = 260;
    await render({ value: 'long text' });
    expect(textareaOf(container).style.height).toBe('260px');
    contentHeight.current = 60;

    await render({ value: '' });

    expect(textareaOf(container).style.height).toBe('60px');
  });

  it('measures the natural height with the inline height cleared first', async () => {
    const heightsRead: string[] = [];
    jest.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLTextAreaElement) {
      heightsRead.push(this.style.height);
      return contentHeight.current;
    });
    await render({ value: 'a' });
    heightsRead.length = 0;

    await render({ value: 'ab' });

    expect(heightsRead.length).toBeGreaterThan(0);
    expect(heightsRead.every((height) => height === '')).toBe(true);
  });

  it('passes typed text on and re-measures at once', async () => {
    const onChangeText = jest.fn();
    await render({ value: '', onChangeText });
    contentHeight.current = 180;

    await act(async () => {
      const node = textareaOf(container);
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(node, 'typed');
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });

    expect(onChangeText).toHaveBeenCalledWith('typed');
    expect(textareaOf(container).style.height).toBe('180px');
  });

  it('still measures when the owner passes no change handler', async () => {
    await render({ value: '' });
    contentHeight.current = 90;

    await act(async () => {
      const node = textareaOf(container);
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(node, 'typed');
      node.dispatchEvent(new Event('input', { bubbles: true }));
    });

    expect(textareaOf(container).style.height).toBe('90px');
  });

  it('leaves a host that is not a textarea alone', async () => {
    mockHost.isTextarea = false;

    await render({ value: 'x' });

    expect(container.querySelector('textarea')).toBeNull();
    expect(container.querySelector('[data-testid="not-a-textarea"]')?.getAttribute('style')).toBeNull();
  });
});
