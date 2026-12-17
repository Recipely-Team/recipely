import { reloadForMissingPage } from '@presentation/base/widgets/feedback/reload-for-missing-page.web';

const missing = new Error('Loading module /_expo/static/js/web/index-old.js failed.\n(error: https://recipely.net/x.js)');

/** A deploy replaces the page files; a tab opened before it asks for one that is gone. */
describe('reloadForMissingPage (web)', () => {
  const reload = jest.fn();
  const stored = new Map<string, string>();
  const browser = { onLine: true };
  const originals = { window: globalThis.window, navigator: globalThis.navigator };

  beforeEach(() => {
    reload.mockClear();
    stored.clear();
    browser.onLine = true;
    Object.assign(globalThis, {
      sessionStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => stored.set(key, value),
      },
    });
    Object.defineProperty(globalThis, 'window', { configurable: true, value: { location: { reload } } });
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: browser });
  });

  afterAll(() => {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: originals.window });
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: originals.navigator });
    Reflect.deleteProperty(globalThis, 'sessionStorage');
  });

  it('reloads an old tab once, then shows the error instead of looping', () => {
    expect(reloadForMissingPage(missing, false)).toBe(true);
    expect(reloadForMissingPage(missing, false)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads whenever the reader asks', () => {
    reloadForMissingPage(missing, false);
    expect(reloadForMissingPage(missing, true)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('keeps the screen when the reader is offline', () => {
    browser.onLine = false;
    expect(reloadForMissingPage(missing, false)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('leaves every other error to the error screen', () => {
    expect(reloadForMissingPage(new Error('render exploded'), true)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
