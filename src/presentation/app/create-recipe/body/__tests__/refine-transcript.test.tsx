/** The expanded refine transcript: who said what, a failed answer looking like a failure, the pending bubble, and closing it. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { isHostNode } from '@presentation/base/test-support/node-props';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import type { ReactTestInstance } from 'react-test-renderer';
import { act } from 'react-test-renderer';
import { ChatRole } from '@domain/drafts/chat-role';
import type { ChatMessage } from '@domain/drafts/chat-message';
import { RefineTranscript } from '@presentation/app/create-recipe/body/refine-transcript';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mount = (chatHistory: readonly ChatMessage[], refining = false) => {
  const onClose = jest.fn();
  return { onClose, ...renderComponent(<RefineTranscript chatHistory={chatHistory} refining={refining} onClose={onClose} />) };
};

/** The bubble that holds `text`: the nearest ancestor view carrying a background colour. */
const bubbleOf = (root: ReactTestInstance, text: string) => {
  const label = root.find((n) => isHostNode(n) && n.props['children'] === text);
  let node: ReactTestInstance | null = label.parent;
  while (node !== null && flatStyle(node.props['style']).backgroundColor === undefined) node = node.parent;
  if (node === null) throw new Error(`no bubble around "${text}"`);
  return flatStyle(node.props['style']);
};

describe('RefineTranscript', () => {
  it('lists every message in order', () => {
    const { root } = mount([
      { role: ChatRole.User, content: 'daha az tuz ekle' },
      { role: ChatRole.Assistant, content: 'Tuzu yarıya indirdim.' },
    ]);
    const lines = textContent(root);

    expect(lines.indexOf('daha az tuz ekle')).toBeGreaterThan(-1);
    expect(lines.indexOf('daha az tuz ekle')).toBeLessThan(lines.indexOf('Tuzu yarıya indirdim.'));
  });

  it('puts the user on the right and the assistant on the left, in different colours', () => {
    const { root } = mount([
      { role: ChatRole.User, content: 'make it vegan' },
      { role: ChatRole.Assistant, content: 'Done.' },
    ]);
    const user = bubbleOf(root, 'make it vegan');
    const assistant = bubbleOf(root, 'Done.');

    expect(user.alignSelf).toBe('flex-end');
    expect(assistant.alignSelf).toBe('flex-start');
    expect(user.backgroundColor).not.toBe(assistant.backgroundColor);
  });

  it('draws a failed assistant answer differently from a normal one', () => {
    const { root } = mount([
      { role: ChatRole.Assistant, content: 'Sorry, that did not work.', error: true },
      { role: ChatRole.Assistant, content: 'Here you go.' },
    ]);

    expect(bubbleOf(root, 'Sorry, that did not work.').backgroundColor).not.toBe(bubbleOf(root, 'Here you go.').backgroundColor);
  });

  it('shows the thinking bubble only while a refinement is pending', () => {
    const idle = mount([{ role: ChatRole.User, content: 'x' }]);
    const pending = mount([{ role: ChatRole.User, content: 'x' }], true);

    expect(textContent(idle.root)).not.toContain(t().createRecipe.refining);
    expect(textContent(pending.root)).toContain(t().createRecipe.refining);
  });

  it('closes from the close button', () => {
    const { root, onClose } = mount([]);

    pressByLabel(root, t().createRecipe.closeAssistant);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('scrolls to the newest message when the content grows', () => {
    const { root } = mount([{ role: ChatRole.User, content: 'x' }]);
    const scroll = root.find((n) => typeof n.props['onContentSizeChange'] === 'function');

    expect(() => act(() => (scroll.props['onContentSizeChange'] as () => void)())).not.toThrow();
  });
});
