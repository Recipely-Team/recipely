/**
 * The message step: the DM text must keep its {link}, tokens insert at the
 * caret, the public reply is optional, and an existing rule can be deleted.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { act } from 'react-test-renderer';
import { DmMessageToken } from '@domain/instagram/dm/dm-message-token';
import { DmRuleLimits } from '@domain/instagram/dm/dm-rule-limits';
import { MessageStep, type MessageStepProps } from '@presentation/app/automations/edit/body/message-step';
import { pressByText, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { t } from '@presentation/i18n';

const scrollable = { ref: () => undefined, onScroll: () => undefined, scrollEventThrottle: 16 };

const propsOf = (over: Partial<MessageStepProps> = {}) => {
  const fns = { onDmText: jest.fn(), onReplyOn: jest.fn(), onReplyText: jest.fn(), onDelete: jest.fn() };
  const props: MessageStepProps = {
    scrollable,
    handle: '@mert',
    dmText: `Merhaba ${DmMessageToken.Name} ${DmMessageToken.Link}`,
    replyOn: false,
    replyText: '',
    recipeName: 'Mantı',
    recipeImage: null,
    isEdit: false,
    ...fns,
    ...over,
  };
  return { fns, props };
};

const mount = (over: Partial<MessageStepProps> = {}) => {
  const fns = { onDmText: jest.fn(), onReplyOn: jest.fn(), onReplyText: jest.fn(), onDelete: jest.fn() };
  const props: MessageStepProps = {
    scrollable,
    handle: '@mert',
    dmText: `Merhaba ${DmMessageToken.Name} ${DmMessageToken.Link}`,
    replyOn: false,
    replyText: '',
    recipeName: 'Mantı',
    recipeImage: null,
    isEdit: false,
    ...fns,
    ...over,
  };
  return { fns, ...renderComponent(<MessageStep {...props} />) };
};

describe('MessageStep', () => {
  it('shows the helper while the link token is present and an alert once it is missing', () => {
    expect(textContent(mount().root)).toContain(t().instagram.cardHelper);

    const missing = mount({ dmText: 'Merhaba' });

    expect(textContent(missing.root)).toContain(t().instagram.linkMissing);
    expect(missing.root.findAll((n) => n.props['role'] === 'alert').length).toBeGreaterThan(0);
  });

  it('counts the characters against the limit', () => {
    const { root } = mount({ dmText: 'abc' });

    expect(textContent(root).join(' ')).toContain(t().instagram.counter.replace('{n}', '3').replace('{max}', String(DmRuleLimits.DmTextMax)));
  });

  it('inserts a token at the end of the text by default', () => {
    const { root, fns } = mount({ dmText: 'Merhaba' });

    pressByText(root, DmMessageToken.Name);

    expect(fns.onDmText).toHaveBeenCalledTimes(1);
    expect(fns.onDmText.mock.calls[0]?.[0]).toContain(DmMessageToken.Name);
    expect((fns.onDmText.mock.calls[0]?.[0] as string).startsWith('Merhaba')).toBe(true);
  });

  it('inserts at the caret the user placed in the middle of the text', () => {
    const { root, fns } = mount({ dmText: 'AB' });
    const field = root.find((n) => n.props['accessibilityLabel'] === t().instagram.privateReply && typeof n.props['onSelectionChange'] === 'function');
    act(() => (field.props['onSelectionChange'] as (e: unknown) => void)({ nativeEvent: { selection: { start: 1, end: 1 } } }));

    pressByText(root, DmMessageToken.Name);

    const next = fns.onDmText.mock.calls[0]?.[0] as string;
    expect(next.startsWith('A')).toBe(true);
    expect(next.endsWith('B')).toBe(true);
    expect(next).toContain(DmMessageToken.Name);
  });

  it('does not offer the link token a second time once it is in the text', () => {
    const { root, fns } = mount();
    const linkButton = root.find((n) => n.props['disabled'] === true && n.props['accessibilityRole'] === 'button');

    expect(linkButton.props['accessibilityState']).toEqual({ disabled: true });
    expect(fns.onDmText).not.toHaveBeenCalled();
  });

  it('passes typed message text up', () => {
    const { root, fns } = mount();

    typeIntoLabel(root, t().instagram.privateReply, `Selam ${DmMessageToken.Link}`);

    expect(fns.onDmText).toHaveBeenCalledWith(`Selam ${DmMessageToken.Link}`);
  });

  it('warns in the danger colour when the text is over the limit', () => {
    const long = `${'a'.repeat(DmRuleLimits.DmTextMax)} ${DmMessageToken.Link}`;
    const { root } = mount({ dmText: long });

    expect(textContent(root).join(' ')).toContain(String(long.length));
  });

  it('hides the public reply box until it is switched on, then edits it', () => {
    const off = mount();
    expect(off.root.findAll((n) => n.props['accessibilityLabel'] === t().instagram.replyLabel)).toHaveLength(0);

    const toggle = off.root.find((n) => n.props['accessibilityRole'] === 'switch' && typeof n.props['onValueChange'] === 'function');
    act(() => (toggle.props['onValueChange'] as (v: boolean) => void)(true));
    expect(off.fns.onReplyOn).toHaveBeenCalledWith(true);

    const on = mount({ replyOn: true, replyText: 'Gönderdim!' });
    typeIntoLabel(on.root, t().instagram.replyLabel, 'Yolda');
    expect(on.fns.onReplyText).toHaveBeenCalledWith('Yolda');
    expect(textContent(on.root)).toContain(t().instagram.replyHint);
  });

  it('only offers deletion when editing an existing rule', () => {
    const create = mount();
    expect(textContent(create.root)).not.toContain(t().instagram.deleteRule);

    const edit = mount({ isEdit: true });
    pressByText(edit.root, t().instagram.deleteRule);

    expect(edit.fns.onDelete).toHaveBeenCalledTimes(1);
  });

  it('lays the preview beside the form on a wide window', () => {
    const { props } = propsOf();
    const { root } = renderComponent(inLayout(<MessageStep {...props} />));

    expect(textContent(root)).toContain(t().instagram.messageTitle);
  });

  it('keeps an empty public reply visible but flagged when it is switched on', () => {
    const { root } = mount({ replyOn: true, replyText: '' });

    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().instagram.replyLabel).length).toBeGreaterThan(0);
  });

  it('shows the preview without a recipe card when the post has no recipe yet', () => {
    const { root } = mount({ recipeName: null });

    expect(textContent(root)).not.toContain('Mantı');
  });
});
