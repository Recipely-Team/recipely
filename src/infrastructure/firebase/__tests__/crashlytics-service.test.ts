/**
 * Firebase Crashlytics wrapper tests — the native module is mocked so no native
 * code is touched. Verifies arguments are forwarded and errors are swallowed.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */

let mockIsWeb = false;
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual<object>('@infrastructure/constants/platform'), isWeb: () => mockIsWeb }));
jest.mock('@infrastructure/firebase/crash-sentinel', () => ({ CrashSentinel: { noteStep: jest.fn(async () => undefined) } }));
jest.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: jest.fn(() => ({ id: 'crashlytics' })),
  log: jest.fn(),
  recordError: jest.fn(),
  setAttributes: jest.fn(async () => undefined),
  setCrashlyticsCollectionEnabled: jest.fn(async () => undefined),
}));

import {
  setCrashReportingEnabled,
  recordCrash,
  logCrashBreadcrumb,
  setCrashAttributes,
  warmUpCrashReporting,
} from '@infrastructure/firebase/crashlytics-service';
import { CrashSentinel } from '@infrastructure/firebase/crash-sentinel';
import {
  getCrashlytics,
  log,
  recordError,
  setAttributes,
  setCrashlyticsCollectionEnabled,
} from '@react-native-firebase/crashlytics';

const CRASHLYTICS = { id: 'crashlytics' };

describe('crashlytics-service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsWeb = false;
  });

  describe('setCrashReportingEnabled', () => {
    it('forwards the flag to Firebase', async () => {
      await setCrashReportingEnabled(false);
      expect(setCrashlyticsCollectionEnabled).toHaveBeenCalledWith(CRASHLYTICS, false);
    });

    it('swallows errors from the native module', async () => {
      jest.mocked(setCrashlyticsCollectionEnabled).mockRejectedValueOnce(new Error('unavailable'));
      await expect(setCrashReportingEnabled(true)).resolves.not.toThrow();
    });
  });

  describe('recordCrash', () => {
    it('records an Error instance directly', () => {
      const error = new Error('boom');
      recordCrash(error);
      expect(recordError).toHaveBeenCalledWith(CRASHLYTICS, error);
    });

    it('wraps a non-Error value into an Error', () => {
      recordCrash('something failed');
      const recorded = jest.mocked(recordError).mock.calls[0]?.[1];
      expect(recorded).toBeInstanceOf(Error);
      expect((recorded as Error).message).toBe('something failed');
    });

    it('logs a breadcrumb before recording when context is given', () => {
      recordCrash(new Error('x'), 'RecipeDetail.load');
      expect(log).toHaveBeenCalledWith(CRASHLYTICS, 'RecipeDetail.load');
      expect(recordError).toHaveBeenCalled();
    });

    it('does not log a breadcrumb when no context is given', () => {
      recordCrash(new Error('x'));
      expect(log).not.toHaveBeenCalled();
    });

    it('swallows errors thrown by the native module', () => {
      jest.mocked(recordError).mockImplementationOnce(() => {
        throw new Error('native crash');
      });
      expect(() => recordCrash(new Error('x'))).not.toThrow();
    });
  });

  describe('logCrashBreadcrumb', () => {
    it('forwards the message to Firebase', () => {
      logCrashBreadcrumb('user opened recipe');
      expect(log).toHaveBeenCalledWith(CRASHLYTICS, 'user opened recipe');
    });
  });

  describe('warmUpCrashReporting', () => {
    it('constructs the Crashlytics instance, which is what installs its JS catch-alls', () => {
      warmUpCrashReporting();
      expect(getCrashlytics).toHaveBeenCalledTimes(1);
    });

    it('never throws at launch when the native module is unavailable', () => {
      jest.mocked(getCrashlytics).mockImplementationOnce(() => {
        throw new Error('native module missing');
      });
      expect(() => warmUpCrashReporting()).not.toThrow();
    });
  });

  describe('setCrashAttributes', () => {
    it('attaches the facts as custom keys on every later report', () => {
      setCrashAttributes({ osVersion: '15', model: 'Pixel 9' });
      expect(setAttributes).toHaveBeenCalledWith(CRASHLYTICS, { osVersion: '15', model: 'Pixel 9' });
    });

    it('swallows a native failure', () => {
      jest.mocked(setAttributes).mockImplementationOnce(() => {
        throw new Error('native');
      });
      expect(() => setCrashAttributes({ model: 'x' })).not.toThrow();
    });
  });

  describe('logCrashBreadcrumb', () => {
    it('also hands the step to the sentinel, so a death that files no report still names where it happened', () => {
      logCrashBreadcrumb('opened recipe');
      expect(CrashSentinel.noteStep).toHaveBeenCalledWith('opened recipe');
    });

    it('swallows a native failure while writing the breadcrumb', () => {
      jest.mocked(log).mockImplementationOnce(() => {
        throw new Error('native');
      });
      expect(() => logCrashBreadcrumb('x')).not.toThrow();
    });
  });

  describe('on the web, where Crashlytics does not exist', () => {
    beforeEach(() => {
      mockIsWeb = true;
    });

    it('every call is a quiet no-op', async () => {
      warmUpCrashReporting();
      await setCrashReportingEnabled(true);
      recordCrash(new Error('x'), 'ctx');
      setCrashAttributes({ a: 'b' });
      logCrashBreadcrumb('step');
      expect(getCrashlytics).not.toHaveBeenCalled();
      expect(CrashSentinel.noteStep).not.toHaveBeenCalled();
    });
  });
});
