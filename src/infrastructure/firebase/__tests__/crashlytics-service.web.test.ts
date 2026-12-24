import * as crashlytics from '@infrastructure/firebase/crashlytics-service.web';

/** The web twin has no imports on purpose (the native SDK would ride into the web bundle); every call must stay inert. */
describe('crashlytics-service (web)', () => {
  it('every report call is a quiet no-op', async () => {
    expect(() => {
      crashlytics.warmUpCrashReporting();
      crashlytics.recordCrash();
      crashlytics.setCrashAttributes();
      crashlytics.logCrashBreadcrumb();
    }).not.toThrow();
    await expect(crashlytics.setCrashReportingEnabled()).resolves.toBeUndefined();
  });
});
