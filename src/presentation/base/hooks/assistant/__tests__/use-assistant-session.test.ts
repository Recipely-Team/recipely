/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/i18n/use-locale', () => ({ useLocale: () => 'tr' }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { AssistantStatus, type AssistantStatusType } from '@application/assistant/session/assistant-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useAssistantSession } from '@presentation/base/hooks/assistant/use-assistant-session';

const mount = (session: { status: AssistantStatusType; deniedReason?: string }) => {
  const actions = {
    startVoice: jest.fn(async (_locale: string) => undefined),
    stopVoice: jest.fn(async () => undefined),
    sendText: jest.fn(),
    setView: jest.fn(),
    toggleMute: jest.fn(),
    clearError: jest.fn(),
  };
  const assistantSessionStore = createStore(() => ({
    session,
    view: 'orb',
    isMuted: false,
    transcript: [],
    remainingSeconds: 120,
    isUnlimited: false,
    error: null,
    ...actions,
  }));
  const hook = renderHookIn(useAssistantSession, { assistantSessionStore } as unknown as Partial<ApplicationStores>);
  return { hook, ...actions };
};

describe('useAssistantSession', () => {
  it.each([[AssistantStatus.Idle], [AssistantStatus.Unavailable]])('starts a voice session, in the app language, when the assistant is %s', (status) => {
    const { hook, startVoice, stopVoice } = mount({ status });

    act(() => hook.current.toggleVoice());

    expect(startVoice).toHaveBeenCalledWith('tr');
    expect(stopVoice).not.toHaveBeenCalled();
  });

  it.each([[AssistantStatus.Connecting], [AssistantStatus.Listening], [AssistantStatus.Thinking], [AssistantStatus.Speaking], [AssistantStatus.Working]])(
    'ends the session when the assistant is %s',
    (status) => {
      const { hook, startVoice, stopVoice } = mount({ status });

      act(() => hook.current.toggleVoice());

      expect(stopVoice).toHaveBeenCalledTimes(1);
      expect(startVoice).not.toHaveBeenCalled();
    },
  );

  it('sends typed text in the app language', () => {
    const { hook, sendText } = mount({ status: AssistantStatus.Idle });

    hook.current.sendText('what can I cook with eggs?');

    expect(sendText).toHaveBeenCalledWith('what can I cook with eggs?', 'tr');
  });

  it('reports why the assistant is unavailable, and nothing otherwise', () => {
    expect(mount({ status: AssistantStatus.Unavailable, deniedReason: 'quota' }).hook.current.deniedReason).toBe('quota');
    expect(mount({ status: AssistantStatus.Idle }).hook.current.deniedReason).toBeNull();
  });
});
