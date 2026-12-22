import { prefetchPages } from '@presentation/bootstrap/prefetch-pages.web';

/** Fetching the other pages too early slowed the first one down, so when it starts is the point. */
describe('prefetchPages (web)', () => {
  const originals = { navigator: globalThis.navigator, window: globalThis.window };
  const link = { rel: 'recipely-page' };
  let finishLoading = (): void => undefined;

  const openPage = (readyState: string, saveData: boolean): void => {
    link.rel = 'recipely-page';
    const define = (name: string, value: object): void => {
      Object.defineProperty(globalThis, name, { configurable: true, value });
    };
    define('navigator', { connection: { saveData } });
    define('document', { readyState, querySelectorAll: () => [link] });
    define('window', {
      addEventListener: (_event: string, listener: () => void) => {
        finishLoading = listener;
      },
    });
    prefetchPages();
  };

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  afterAll(() => {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: originals.navigator });
    Object.defineProperty(globalThis, 'window', { configurable: true, value: originals.window });
    Reflect.deleteProperty(globalThis, 'document');
  });

  it('waits until the page the reader opened has loaded', () => {
    openPage('interactive', false);
    jest.runAllTimers();
    expect(link.rel).toBe('recipely-page');
    finishLoading();
    jest.runAllTimers();
    expect(link.rel).toBe('prefetch');
  });

  it('leaves the line to the opened page for a while after it loaded', () => {
    openPage('complete', false);
    jest.advanceTimersByTime(4000);
    expect(link.rel).toBe('recipely-page');
    jest.advanceTimersByTime(1000);
    expect(link.rel).toBe('prefetch');
  });

  it('fetches nothing ahead for a reader who saves data', () => {
    openPage('complete', true);
    jest.runAllTimers();
    expect(link.rel).toBe('recipely-page');
  });
});
