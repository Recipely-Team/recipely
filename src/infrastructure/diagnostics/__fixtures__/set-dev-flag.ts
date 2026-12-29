/** Switches the runtime's `__DEV__` flag for a test (a release build is `false`); restore it to `true` in `afterEach`. */
export const setDevFlag = (isDev: boolean): void => {
  (globalThis as unknown as { __DEV__: boolean }).__DEV__ = isDev;
};
