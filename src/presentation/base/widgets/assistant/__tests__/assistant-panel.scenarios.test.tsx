/**
 * The assistant panel's own decisions: a failed request outranks the status line (and shows its
 * diagnostic only in a dev build), voice and typing swap in the stage, a muted mic offers to be
 * turned back on, and the panel is sized for the window it lives in.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

const mockBuild = { isDev: false };
jest.mock('@infrastructure/constants/app-variant', () => ({
  get IS_DEV_BUILD() {
    return mockBuild.isDev;
  },
}));

const mockSession = {
  status: 'listening',
  view: 'open',
  level: 0,
  isMuted: false,
  transcript: [],
  remainingSeconds: 600,
  isUnlimited: false,
  deniedReason: null as string | null,
  error: null as { message: string } | null,
  clearError: jest.fn(),
  setView: jest.fn(),
  toggleMute: jest.fn(),
  toggleVoice: jest.fn(),
  sendText: jest.fn(),
};
jest.mock('@presentation/base/hooks/assistant/use-assistant-session', () => ({
  useAssistantSession: () => mockSession,
}));

import { act } from 'react-test-renderer';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { create } from 'zustand';
import type { ApplicationStores } from '@application/di/application-stores';
import { AssistantStatus } from '@application/assistant/session/assistant-status';
import { AssistantPanel } from '@presentation/base/widgets/assistant/views/assistant-panel';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mounted: { unmount: () => void }[] = [];

const mount = (layout: Parameters<typeof inLayout>[1] = { isExpanded: false, hasTopNavigation: false }) => {
  const fns = { onClose: jest.fn(), onMinimize: jest.fn() };
  const result = renderComponent(inLayout(<AssistantPanel {...fns} bottomOffset={0} />, layout), {
    assistantSessionStore: create(() => ({ level: 0 })),
  } as unknown as Partial<ApplicationStores>);
  mounted.push(result.renderer);
  return { fns, ...result };
};

beforeEach(() => {
  Object.assign(mockSession, { status: AssistantStatus.Listening, isMuted: false, deniedReason: null, error: null });
  mockSession.clearError.mockClear();
  mockSession.sendText.mockClear();
  mockSession.toggleMute.mockClear();
  mockBuild.isDev = false;
});

afterEach(() => {
  act(() => {
    while (mounted.length > 0) mounted.pop()?.unmount();
  });
});

describe('AssistantPanel scenarios', () => {
  it('says the request failed without the diagnostic in a release build', () => {
    mockSession.error = { message: 'socket 1011' };

    const { root } = mount();

    expect(textContent(root)).toContain(t().assistant.requestFailed);
    expect(textContent(root).join(' ')).not.toContain('socket 1011');
  });

  it('appends the diagnostic to the failure notice in a dev build', () => {
    mockBuild.isDev = true;
    mockSession.error = { message: 'socket 1011' };

    const { root } = mount();

    expect(textContent(root).join(' ')).toContain(`${t().assistant.requestFailed} · socket 1011`);
  });

  it('clears a failure when the panel is closed', () => {
    mockSession.error = { message: 'boom' };
    const { root, fns } = mount();

    pressByLabel(root, t().assistant.close);

    expect(mockSession.clearError).toHaveBeenCalledTimes(1);
    expect(fns.onClose).toHaveBeenCalledTimes(1);
  });

  it('minimizes without ending the session', () => {
    const { root, fns } = mount();

    pressByLabel(root, t().assistant.minimize);

    expect(fns.onMinimize).toHaveBeenCalledTimes(1);
    expect(fns.onClose).not.toHaveBeenCalled();
  });

  it('switches from voice to the typing composer and back, sending a typed message after clearing the failure', () => {
    mockSession.error = { message: 'boom' };
    const { root } = mount();

    pressByLabel(root, t().assistant.keyboard);
    typeIntoLabel(root, t().assistant.placeholder, 'pasta tarifi');
    pressByLabel(root, t().assistant.send);

    expect(mockSession.clearError).toHaveBeenCalledTimes(1);
    expect(mockSession.sendText).toHaveBeenCalledWith('pasta tarifi');

    pressByLabel(root, t().assistant.voice);
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().assistant.keyboard).length).toBeGreaterThan(0);
  });

  it('offers Mute while the mic is open and Unmute once it is muted', () => {
    const open = mount();
    expect(open.root.findAll((n) => n.props['accessibilityLabel'] === t().assistant.mute).length).toBeGreaterThan(0);
    pressByLabel(open.root, t().assistant.mute);
    expect(mockSession.toggleMute).toHaveBeenCalledTimes(1);

    mockSession.isMuted = true;
    const muted = mount();

    expect(muted.root.findAll((n) => n.props['accessibilityLabel'] === t().assistant.unmute).length).toBeGreaterThan(0);
    expect(muted.root.findAll((n) => n.props['accessibilityLabel'] === t().assistant.mute)).toHaveLength(0);
  });

  it('is a full-width sheet on a phone and a fixed-width, capped panel on a wide window', () => {
    const widthOf = (layout: Parameters<typeof inLayout>[1]) => {
      const { root } = mount(layout);
      return flatStyle(root.find((n) => n.props['pointerEvents'] === 'box-none' && flatStyle(n.props['style']).gap !== undefined).props['style']).width;
    };

    const phone = widthOf({ isExpanded: false, hasTopNavigation: false });
    const wideWithHeader = widthOf({ isExpanded: true, hasTopNavigation: true });
    const wideWithoutHeader = widthOf({ isExpanded: true, hasTopNavigation: false });

    expect(phone).toBe('100%');
    expect(typeof wideWithHeader).toBe('number');
    expect(wideWithoutHeader).toBe(wideWithHeader);
  });
});
