/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockIsWeb = false;
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual<object>('@infrastructure/constants/platform'), isWeb: () => mockIsWeb }));
jest.mock('@infrastructure/firebase/crashlytics-service', () => ({ recordCrash: jest.fn(), warmUpCrashReporting: jest.fn(), setCrashReportingEnabled: jest.fn() }));
jest.mock('@infrastructure/device/is-emulator', () => ({ isEmulator: jest.fn(() => false) }));
jest.mock('@infrastructure/firebase/crash-sentinel', () => ({
  CrashSentinel: { consumePreviousSession: jest.fn(), arm: jest.fn(), disarm: jest.fn() },
}));

import { setDevFlag } from '@infrastructure/diagnostics/__fixtures__/set-dev-flag';
import { AppState } from 'react-native';
import { recordCrash, setCrashReportingEnabled, warmUpCrashReporting } from '@infrastructure/firebase/crashlytics-service';
import { isEmulator } from '@infrastructure/device/is-emulator';
import { CrashSentinel } from '@infrastructure/firebase/crash-sentinel';
import { installCrashHandlers } from '@infrastructure/firebase/install-crash-handlers';

type StatusListener = (status: string) => void;

describe('installCrashHandlers', () => {
  let listener: StatusListener | null = null;

  /** Lets the fire-and-forget sentinel startup finish before asserting. */
  const settle = async (): Promise<void> => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockIsWeb = false;
    listener = null;
    setDevFlag(false);
    jest.mocked(CrashSentinel.consumePreviousSession).mockResolvedValue(null);
    jest.mocked(CrashSentinel.arm).mockResolvedValue(undefined);
    jest.mocked(CrashSentinel.disarm).mockResolvedValue(undefined);
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_type: string, handler: StatusListener) => {
      listener = handler;
      return { remove: jest.fn() };
    }) as unknown as typeof AppState.addEventListener);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    setDevFlag(true);
  });

  it('installs nothing on the web', () => {
    mockIsWeb = true;
    installCrashHandlers();
    expect(warmUpCrashReporting).not.toHaveBeenCalled();
    expect(AppState.addEventListener).not.toHaveBeenCalled();
  });

  it('warms up crash reporting but skips the sentinel in development, where reloads would report phantom crashes', async () => {
    setDevFlag(true);
    installCrashHandlers();
    await settle();
    expect(warmUpCrashReporting).toHaveBeenCalledTimes(1);
    expect(CrashSentinel.arm).not.toHaveBeenCalled();
    expect(AppState.addEventListener).not.toHaveBeenCalled();
  });

  it('arms the sentinel on a normal launch and reports nothing when the last session ended cleanly', async () => {
    installCrashHandlers();
    await settle();
    expect(CrashSentinel.arm).toHaveBeenCalledTimes(1);
    expect(recordCrash).not.toHaveBeenCalled();
  });

  it('reports a session that never said goodbye, naming the last step it reached', async () => {
    jest.mocked(CrashSentinel.consumePreviousSession).mockResolvedValue('opened recipe');
    installCrashHandlers();
    await settle();
    const [error, context] = jest.mocked(recordCrash).mock.calls[0] ?? [];
    expect((error as Error).message).toBe('app died without running any handler, last step: opened recipe');
    expect(context).toBe('CrashSentinel.previousSession');
  });

  it('sends nothing from an emulator: a test run is not a user', async () => {
    jest.mocked(isEmulator).mockReturnValueOnce(true);
    installCrashHandlers();
    await settle();
    expect(setCrashReportingEnabled).toHaveBeenCalledWith(false);
    expect(CrashSentinel.arm).not.toHaveBeenCalled();
  });

  it('leaves reporting as it is on a phone', () => {
    installCrashHandlers();
    expect(setCrashReportingEnabled).not.toHaveBeenCalled();
  });

  // Android starts the process for a push too; killed there, it never says goodbye and read as a crash.
  it('does not watch a process Android started in the background, until it is opened', async () => {
    const shown = AppState.currentState;
    AppState.currentState = 'background';
    installCrashHandlers();
    await settle();
    expect(CrashSentinel.arm).not.toHaveBeenCalled();
    listener?.('active');
    expect(CrashSentinel.arm).toHaveBeenCalledTimes(1);
    AppState.currentState = shown;
  });

  it('never throws at launch, even when the sentinel cannot read its marker', async () => {
    jest.mocked(CrashSentinel.consumePreviousSession).mockRejectedValue(new Error('disk'));
    expect(() => installCrashHandlers()).not.toThrow();
    await settle();
    expect(CrashSentinel.arm).not.toHaveBeenCalled();
  });

  it('disarms when the app goes to the background, so a clean exit leaves no marker, and re-arms on return', () => {
    installCrashHandlers();
    listener?.('background');
    expect(CrashSentinel.disarm).toHaveBeenCalledTimes(1);
    jest.mocked(CrashSentinel.arm).mockClear();
    listener?.('active');
    expect(CrashSentinel.arm).toHaveBeenCalledTimes(1);
  });

  it('ignores the transient inactive state (an iOS call or app switcher)', () => {
    installCrashHandlers();
    jest.mocked(CrashSentinel.arm).mockClear();
    listener?.('inactive');
    expect(CrashSentinel.disarm).not.toHaveBeenCalled();
    expect(CrashSentinel.arm).not.toHaveBeenCalled();
  });
});
