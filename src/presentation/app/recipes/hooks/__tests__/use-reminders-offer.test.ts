/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => false }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showWarningToast: jest.fn() }));
jest.mock('@application/notifications/ensure-push-registration', () => ({ ensurePushRegistration: jest.fn() }));

import type { ApplicationStores } from '@application/di/application-stores';
import { ensurePushRegistration } from '@application/notifications/ensure-push-registration';
import { showWarningToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useRemindersOffer } from '@presentation/app/recipes/hooks/use-reminders-offer';
import { act } from 'react-test-renderer';

const NOW = new Date('2026-06-15T12:00:00.000Z');

interface Fakes {
  shouldOffer: jest.Mock;
  setChoice: jest.Mock;
}

const mount = (isBlocked: boolean, fakes: Fakes): ReturnType<typeof renderHookIn<ReturnType<typeof useRemindersOffer>>> =>
  renderHookIn(() => useRemindersOffer(isBlocked), {
    shouldOfferReminders: { execute: fakes.shouldOffer },
    setRemindersChoice: { execute: fakes.setChoice },
  } as unknown as Partial<ApplicationStores>);

const settle = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve();
  });
};

describe('useRemindersOffer on a phone', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'queueMicrotask', 'setImmediate'] });
    jest.clearAllMocks();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('asks the use case with the current time and shows the question when it says yes', async () => {
    const fakes: Fakes = { shouldOffer: jest.fn(async () => true), setChoice: jest.fn() };
    const hook = mount(false, fakes);
    await settle();

    expect(fakes.shouldOffer).toHaveBeenCalledWith(NOW.getTime());
    expect(hook.current.visible).toBe(true);
  });

  it('stays hidden while another sheet is up even though the question is due', async () => {
    const fakes: Fakes = { shouldOffer: jest.fn(async () => true), setChoice: jest.fn() };
    const hook = mount(true, fakes);
    await settle();

    expect(hook.current.visible).toBe(false);
  });

  it('stays hidden when the use case says the question was answered before', async () => {
    const fakes: Fakes = { shouldOffer: jest.fn(async () => false), setChoice: jest.fn() };
    const hook = mount(false, fakes);
    await settle();

    expect(hook.current.visible).toBe(false);
  });

  it('stays hidden, without crashing, when the eligibility check rejects', async () => {
    const fakes: Fakes = { shouldOffer: jest.fn(async () => Promise.reject(new Error('storage'))), setChoice: jest.fn() };
    const hook = mount(false, fakes);
    await settle();

    expect(hook.current.visible).toBe(false);
  });

  it('does not show the question when the screen closed before the answer arrived', async () => {
    let resolveOffer: (v: boolean) => void = () => undefined;
    const fakes: Fakes = { shouldOffer: jest.fn(() => new Promise<boolean>((r) => { resolveOffer = r; })), setChoice: jest.fn() };
    const hook = mount(false, fakes);
    hook.unmount();
    resolveOffer(true);
    await settle();

    expect(hook.current.visible).toBe(false);
  });

  it('accepting hides the question, registers for push and shows no warning when reminders turned on', async () => {
    const fakes: Fakes = { shouldOffer: jest.fn(async () => true), setChoice: jest.fn(async () => true) };
    const hook = mount(false, fakes);
    await settle();

    act(() => hook.current.onAccept());
    await settle();

    expect(fakes.setChoice).toHaveBeenCalledWith(true, expect.anything(), NOW.getTime());
    expect(hook.current.visible).toBe(false);
    expect(ensurePushRegistration).toHaveBeenCalledTimes(1);
    expect(showWarningToast).not.toHaveBeenCalled();
  });

  it('accepting without notification permission warns the user and does not register for push', async () => {
    const fakes: Fakes = { shouldOffer: jest.fn(async () => true), setChoice: jest.fn(async () => false) };
    const hook = mount(false, fakes);
    await settle();

    act(() => hook.current.onAccept());
    await settle();

    expect(showWarningToast).toHaveBeenCalledTimes(1);
    expect(ensurePushRegistration).not.toHaveBeenCalled();
  });

  it('declining stores a no silently, without a warning or a push registration', async () => {
    const fakes: Fakes = { shouldOffer: jest.fn(async () => true), setChoice: jest.fn(async () => false) };
    const hook = mount(false, fakes);
    await settle();

    act(() => hook.current.onDecline());
    await settle();

    expect(fakes.setChoice).toHaveBeenCalledWith(false, expect.anything(), NOW.getTime());
    expect(hook.current.visible).toBe(false);
    expect(showWarningToast).not.toHaveBeenCalled();
    expect(ensurePushRegistration).not.toHaveBeenCalled();
  });

  it('survives the choice failing to save', async () => {
    const fakes: Fakes = { shouldOffer: jest.fn(async () => true), setChoice: jest.fn(async () => Promise.reject(new Error('disk'))) };
    const hook = mount(false, fakes);
    await settle();

    act(() => hook.current.onDecline());
    await settle();

    expect(hook.current.visible).toBe(false);
    expect(showWarningToast).not.toHaveBeenCalled();
  });
});
