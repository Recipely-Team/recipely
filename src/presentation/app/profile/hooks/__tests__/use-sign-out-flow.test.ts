/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockEnterApp = jest.fn();
let mockOnYes: () => void = () => undefined;
let mockOnNo: () => void = () => undefined;
jest.mock('expo-router', () => ({ useRouter: () => ({}) }));
jest.mock('@presentation/navigation/enter-app', () => ({ enterApp: (...args: unknown[]) => mockEnterApp(...args) }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showSuccessToast: jest.fn() }));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-confirmation', () => ({
  useAssistantConfirmation: (_isOpen: boolean, onYes: () => void, onNo: () => void) => {
    mockOnYes = onYes;
    mockOnNo = onNo;
  },
}));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useSignOutFlow } from '@presentation/app/profile/hooks/use-sign-out-flow';
import { t } from '@presentation/i18n';

const mount = (signOut: () => Promise<unknown>): ReturnType<typeof renderHookIn<ReturnType<typeof useSignOutFlow>>> =>
  renderHookIn(() => useSignOutFlow(), { authStore: createStore(() => ({ signOut })) } as unknown as Partial<ApplicationStores>);

describe('useSignOutFlow', () => {
  beforeEach(() => jest.clearAllMocks());

  it('opens and closes the confirmation', () => {
    const hook = mount(async () => null);

    act(() => hook.current.open());
    expect(hook.current.isVisible).toBe(true);
    act(() => hook.current.close());

    expect(hook.current.isVisible).toBe(false);
  });

  it('signs out, lands on the feed and says so', async () => {
    const signOut = jest.fn(async () => null);
    const hook = mount(signOut);
    act(() => hook.current.open());

    await act(async () => hook.current.confirm());

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(hook.current.isVisible).toBe(false);
    expect(mockEnterApp).toHaveBeenCalledWith(expect.anything(), RoutePaths.recipes);
    expect(showSuccessToast).toHaveBeenCalledWith(t().settings.signedOut);
  });

  it('takes a spoken yes as the confirmation', async () => {
    const signOut = jest.fn(async () => null);
    const hook = mount(signOut);
    act(() => hook.current.open());

    await act(async () => mockOnYes());

    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('takes a spoken no as a cancel and stays signed in', () => {
    const signOut = jest.fn(async () => null);
    const hook = mount(signOut);
    act(() => hook.current.open());

    act(() => mockOnNo());

    expect(hook.current.isVisible).toBe(false);
    expect(signOut).not.toHaveBeenCalled();
  });
});
