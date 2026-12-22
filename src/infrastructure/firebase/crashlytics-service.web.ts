/**
 * **Crash reporting on the web: nothing to do.**
 *
 * @remarks
 * - Crashlytics has no web SDK; `crashlytics-service.ts` returned early on the
 *   web from every call. Its `require('@react-native-firebase/crashlytics')`
 *   still put React Native Firebase — `app`, `analytics` and a bundled Firebase
 *   JS SDK, ~230 KB — into the web's entry file, ahead of every first paint.
 * - This twin keeps the same exports with no imports, so the web bundle carries
 *   none of it. The web reports through `analytics-service.web.ts`.
 */
export const warmUpCrashReporting = (): void => {};

/** No collection to toggle on the web. */
export const setCrashReportingEnabled = (): Promise<void> => Promise.resolve();

/** No crash store on the web. */
export const recordCrash = (): void => {};

/** No crash report on the web to attach facts to. */
export const setCrashAttributes = (): void => {};

/** No crash report on the web to leave a breadcrumb in. */
export const logCrashBreadcrumb = (): void => {};
