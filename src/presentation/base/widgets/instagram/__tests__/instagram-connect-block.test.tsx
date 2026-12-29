/** Connect with Instagram: idle, waiting on the login (cannot be pressed twice), cancelled notice, optional body and manual link. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);

import { InstagramConnectBlock } from '@presentation/base/widgets/instagram/instagram-connect-block';
import { InstagramConnectPhase, type InstagramConnectPhaseType } from '@presentation/base/widgets/instagram/instagram-connect-phase';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const mount = (phase: InstagramConnectPhaseType, over: { showBody?: boolean; withManual?: boolean } = {}) => {
  const fns = { onConnect: jest.fn(), onManual: jest.fn() };
  const view = renderComponent(
    <InstagramConnectBlock phase={phase} label="Connect with Instagram" showBody={over.showBody ?? false} onConnect={fns.onConnect} {...(over.withManual === true ? { onManual: fns.onManual } : {})} />,
  );
  return { fns, ...view };
};

describe('InstagramConnectBlock', () => {
  it('offers the connect label and starts the login', () => {
    const { root, fns } = mount(InstagramConnectPhase.Idle);

    pressByText(root, 'Connect with Instagram');

    expect(fns.onConnect).toHaveBeenCalledTimes(1);
    expect(textContent(root)).not.toContain(t().instagram.cancelled);
  });

  it('says it is waiting and cannot be pressed again while the login is open', () => {
    const { root } = mount(InstagramConnectPhase.Waiting);
    const button = root.find((n) => n.props['accessibilityRole'] === 'button' && typeof n.props['onPress'] === 'function');

    expect(textContent(root)).toContain(t().instagram.connecting);
    expect(textContent(root)).not.toContain('Connect with Instagram');
    expect(button.props['disabled']).toBe(true);
    expect(button.props['accessibilityState']).toEqual({ disabled: true, busy: true });
    expect(flatStyle((button.props['style'] as (s: { pressed: boolean }) => unknown)({ pressed: true })).opacity).toBe(opacities.disabled);
  });

  it('tells the user nothing was linked after they cancelled, and lets them try again', () => {
    const { root, fns } = mount(InstagramConnectPhase.Cancelled);

    expect(textContent(root)).toContain(t().instagram.cancelled);
    pressByText(root, 'Connect with Instagram');
    expect(fns.onConnect).toHaveBeenCalledTimes(1);
  });

  it('explains why only where asked to', () => {
    expect(textContent(mount(InstagramConnectPhase.Idle, { showBody: true }).root)).toContain(t().instagram.connectBody);
    expect(textContent(mount(InstagramConnectPhase.Idle).root)).not.toContain(t().instagram.connectBody);
  });

  it('offers the manual handle form only when there is one, and not while waiting', () => {
    const none = mount(InstagramConnectPhase.Idle);
    const idle = mount(InstagramConnectPhase.Idle, { withManual: true });
    const waiting = mount(InstagramConnectPhase.Waiting, { withManual: true });

    expect(textContent(none.root)).not.toContain(t().instagram.manual);
    pressByText(idle.root, t().instagram.manual);
    expect(idle.fns.onManual).toHaveBeenCalledTimes(1);
    expect(waiting.root.find((n) => n.props['accessibilityRole'] === 'button' && n.props['disabled'] === true && textContent(n).includes(t().instagram.manual))).toBeDefined();
  });

  it('dims the button while it is pressed', () => {
    const { root } = mount(InstagramConnectPhase.Idle);

    expect(resolvePressStyles(root, { pressed: true }).map((style) => flatStyle(style).opacity)).toContain(opacities.pressed);
  });
});
