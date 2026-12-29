/**
 * The assistant pill: nothing when the assistant is not offered, the orb on a
 * phone and the dock on a wide window, and the session toggled by open / end.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
import type { ReactTestInstance } from 'react-test-renderer';

const mockSession = {
  status: 'idle',
  view: 'closed',
  setView: jest.fn(),
  isMuted: false,
  transcript: [],
  deniedReason: null as string | null,
  error: null as unknown,
  clearError: jest.fn(),
  toggleMute: jest.fn(),
  toggleVoice: jest.fn(),
  sendText: jest.fn(),
};
const mockEnv = { isOffered: true, isExpanded: false, hasTopNavigation: false, tabBar: null as unknown, keyboard: 0, clearance: 0 };

jest.mock('@presentation/base/hooks/assistant/use-assistant-session', () => ({ useAssistantSession: () => mockSession }));
jest.mock('@presentation/base/hooks/assistant/use-assistant-is-offered', () => ({ useAssistantIsOffered: () => mockEnv.isOffered }));
jest.mock('@presentation/base/hooks/assistant/use-assistant-floating-clearance', () => ({ useAssistantFloatingClearance: () => mockEnv.clearance }));
jest.mock('@presentation/base/hooks/interaction/use-keyboard-height', () => ({ useKeyboardHeight: () => mockEnv.keyboard }));
jest.mock('@presentation/navigation/use-tab-bar-state', () => ({ useTabBarState: () => mockEnv.tabBar }));
jest.mock('@presentation/base/responsive/use-layout', () => ({
  useLayout: () => ({ isExpanded: mockEnv.isExpanded, hasTopNavigation: mockEnv.hasTopNavigation }),
}));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-timer-actions', () => ({ useAssistantTimerActions: () => undefined }));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-reach-actions', () => ({ useAssistantReachActions: () => undefined }));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-global-actions', () => ({ useAssistantGlobalActions: () => undefined }));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-report-actions', () => ({ useAssistantReportActions: () => undefined }));
jest.mock('@presentation/base/hooks/assistant/use-assistant-screen-context', () => ({ useAssistantScreenContext: () => undefined }));
jest.mock('@presentation/base/hooks/assistant/os/use-os-assistant-invocations', () => ({ useOsAssistantInvocations: () => undefined }));
jest.mock('@presentation/base/hooks/assistant/os/use-os-assistant-credentials', () => ({ useOsAssistantCredentials: () => undefined }));
jest.mock('@presentation/base/hooks/assistant/os/use-os-entity-catalogue-sync', () => ({ useOsEntityCatalogueSync: () => undefined }));
jest.mock('@presentation/base/widgets/assistant/views/assistant-fab', () => ({ AssistantFab: (p: object) => jest.requireActual<typeof import('react')>('react').createElement('mock-fab', p) }));
jest.mock('@presentation/base/widgets/assistant/views/assistant-mini-bar', () => ({ AssistantMiniBar: (p: object) => jest.requireActual<typeof import('react')>('react').createElement('mock-mini', p) }));
jest.mock('@presentation/base/widgets/assistant/views/assistant-orb-surface', () => ({ AssistantOrbSurface: (p: object) => jest.requireActual<typeof import('react')>('react').createElement('mock-orb', p) }));
jest.mock('@presentation/base/widgets/assistant/views/assistant-panel', () => ({ AssistantPanel: (p: object) => jest.requireActual<typeof import('react')>('react').createElement('mock-panel', p) }));

import { act } from 'react-test-renderer';
import { AssistantDenialReason } from '@domain/assistant/session/assistant-denial-reason';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { AssistantPill } from '@presentation/base/widgets/assistant/assistant-pill';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';
import { t } from '@presentation/i18n';

const part = (root: ReactTestInstance, type: string): ReactTestInstance | undefined => root.findAllByType(type as never)[0];
const call = (node: ReactTestInstance | undefined, prop: string, ...args: unknown[]): void => {
  if (node === undefined) throw new Error(`missing ${prop}`);
  act(() => (node.props[prop] as (...a: unknown[]) => void)(...args));
};

describe('AssistantPill', () => {
  beforeEach(() => {
    Object.assign(mockSession, { status: 'idle', view: 'closed', deniedReason: null, error: null, isMuted: false, transcript: [] });
    Object.assign(mockEnv, { isOffered: true, isExpanded: false, hasTopNavigation: false, tabBar: null, keyboard: 0, clearance: 0 });
    for (const fn of [mockSession.setView, mockSession.clearError, mockSession.toggleMute, mockSession.toggleVoice, mockSession.sendText]) fn.mockClear();
  });

  it('renders nothing when the assistant is not offered', () => {
    mockEnv.isOffered = false;

    const { root } = renderComponent(<AssistantPill />);

    expect(['mock-fab', 'mock-orb', 'mock-panel', 'mock-mini'].flatMap((type) => root.findAllByType(type as never))).toHaveLength(0);
  });

  it('hangs up a live session when the assistant stops being offered', () => {
    mockEnv.isOffered = false;
    mockSession.status = 'listening';

    renderComponent(<AssistantPill />);

    expect(mockSession.toggleVoice).toHaveBeenCalledTimes(1);
  });

  it('does not start or stop anything when it is not offered and already idle', () => {
    mockEnv.isOffered = false;

    renderComponent(<AssistantPill />);

    expect(mockSession.toggleVoice).not.toHaveBeenCalled();
  });

  it('opens the orb and starts the voice session when the phone button is tapped', () => {
    const { root } = renderComponent(<AssistantPill />);

    call(part(root, 'mock-fab'), 'onOpen');

    expect(mockSession.setView).toHaveBeenCalledWith('open');
    expect(mockSession.toggleVoice).toHaveBeenCalledTimes(1);
  });

  it('opens without restarting a session that is already live', () => {
    mockSession.status = 'listening';
    const { root } = renderComponent(<AssistantPill />);

    call(part(root, 'mock-fab'), 'onOpen');

    expect(mockSession.toggleVoice).not.toHaveBeenCalled();
  });

  it('shows the orb instead of the button on a phone while open, and ending closes it and hangs up', () => {
    mockSession.view = 'open';
    mockSession.status = 'listening';
    const { root } = renderComponent(<AssistantPill />);

    expect(part(root, 'mock-fab')).toBeUndefined();
    call(part(root, 'mock-orb'), 'onClose');

    expect(mockSession.toggleVoice).toHaveBeenCalledTimes(1);
    expect(mockSession.setView).toHaveBeenCalledWith('closed');
  });

  it('closing an idle orb does not toggle the voice session', () => {
    mockSession.view = 'open';
    const { root } = renderComponent(<AssistantPill />);

    call(part(root, 'mock-orb'), 'onClose');

    expect(mockSession.toggleVoice).not.toHaveBeenCalled();
  });

  it('clears the previous error before sending a typed message', () => {
    mockSession.view = 'open';
    const { root } = renderComponent(<AssistantPill />);

    call(part(root, 'mock-orb'), 'onSend', 'merhaba');

    expect(mockSession.clearError).toHaveBeenCalled();
    expect(mockSession.sendText).toHaveBeenCalledWith('merhaba');
  });

  it('tells the user the request failed, in a danger tone, when the session has an error', () => {
    mockSession.view = 'open';
    mockSession.error = new Error('boom');
    const { root } = renderComponent(<AssistantPill />);

    const orb = part(root, 'mock-orb');

    expect(orb?.props['notice']).toBe(t().assistant.requestFailed);
    expect(orb?.props['noticeTone']).toBe(SeverityType.Danger);
  });

  it('warns about a denied microphone', () => {
    mockSession.view = 'open';
    mockSession.deniedReason = AssistantDenialReason.MicrophoneDenied;
    const { root } = renderComponent(<AssistantPill />);

    expect(part(root, 'mock-orb')?.props['noticeTone']).toBe(SeverityType.Warning);
  });

  it('keeps the phone button above the tab bar and the floating clearance', () => {
    const base = renderComponent(<AssistantPill />);
    const baseDock = base.root.findAll((n) => Array.isArray(n.props['style']) && n.props['pointerEvents'] === 'box-none')[0];
    const flat = (n: ReactTestInstance | undefined): number =>
      (Object.assign({}, ...(n?.props['style'] as object[]).flat()) as { bottom: number }).bottom;
    const withoutBar = flat(baseDock);

    mockEnv.tabBar = {};
    mockEnv.clearance = 40;
    const raised = renderComponent(<AssistantPill />);
    const raisedDock = raised.root.findAll((n) => Array.isArray(n.props['style']) && n.props['pointerEvents'] === 'box-none')[0];

    expect(flat(raisedDock)).toBeGreaterThan(withoutBar + 40);
  });

  it('ignores the tab bar when the top navigation is shown', () => {
    mockEnv.tabBar = {};
    mockEnv.hasTopNavigation = true;
    mockEnv.isExpanded = true;
    const { root } = renderComponent(<AssistantPill />);

    expect(part(root, 'mock-fab')).toBeDefined();
  });

  describe('on a wide window', () => {
    beforeEach(() => {
      mockEnv.isExpanded = true;
    });

    it('shows the panel when open and minimising a live session turns it into the mini bar', () => {
      mockSession.view = 'open';
      mockSession.status = 'listening';
      const { root } = renderComponent(<AssistantPill />);

      call(part(root, 'mock-panel'), 'onMinimize');

      expect(mockSession.setView).toHaveBeenCalledWith('mini');
    });

    it('minimising an idle session closes it instead', () => {
      mockSession.view = 'open';
      const { root } = renderComponent(<AssistantPill />);

      call(part(root, 'mock-panel'), 'onMinimize');

      expect(mockSession.setView).toHaveBeenCalledWith('closed');
    });

    it('shows the mini bar, which expands, mutes and ends', () => {
      mockSession.view = 'mini';
      mockSession.status = 'listening';
      const { root } = renderComponent(<AssistantPill />);
      const mini = part(root, 'mock-mini');

      call(mini, 'onExpand');
      call(mini, 'onToggleMute');
      call(mini, 'onEnd');

      expect(mockSession.setView).toHaveBeenCalledWith('open');
      expect(mockSession.toggleMute).toHaveBeenCalled();
      expect(mockSession.setView).toHaveBeenLastCalledWith('closed');
      expect(mockSession.toggleVoice).toHaveBeenCalledTimes(1);
    });

    it('lifts the dock above the keyboard', () => {
      mockEnv.keyboard = 300;
      const { root } = renderComponent(<AssistantPill />);
      const dock = root.findAll((n) => Array.isArray(n.props['style']) && n.props['pointerEvents'] === 'box-none')[0];

      const bottom = (Object.assign({}, ...(dock?.props['style'] as object[]).flat()) as { bottom: number }).bottom;

      expect(bottom).toBeGreaterThanOrEqual(300);
    });

    it('opens from the button when closed', () => {
      const { root } = renderComponent(<AssistantPill />);

      call(part(root, 'mock-fab'), 'onOpen');

      expect(mockSession.setView).toHaveBeenCalledWith('open');
    });
  });
});
