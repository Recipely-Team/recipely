/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockAuthSession = jest.fn();
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: (...args: unknown[]) => mockAuthSession(...args) }));

import { openInstagramLogin } from '@presentation/base/utils/instagram/open-instagram-login';
import { openInstagramLogin as openInstagramLoginOnWeb } from '@presentation/base/utils/instagram/open-instagram-login.web';

describe('openInstagramLogin on a device', () => {
  beforeEach(() => jest.clearAllMocks());

  it('opens the login in the in-app browser session and hands back where it returned to', async () => {
    mockAuthSession.mockResolvedValue({ type: 'success', url: 'recipely://instagram?code=abc' });

    const returned = await openInstagramLogin('https://instagram.example/login', 'recipely://instagram');

    expect(mockAuthSession).toHaveBeenCalledWith('https://instagram.example/login', 'recipely://instagram');
    expect(returned).toBe('recipely://instagram?code=abc');
  });

  it.each([['cancel'], ['dismiss']])('hands back nothing when the user closed the browser (%s)', async (type) => {
    mockAuthSession.mockResolvedValue({ type });

    expect(await openInstagramLogin('https://instagram.example/login', 'recipely://instagram')).toBeNull();
  });
});

describe('openInstagramLogin on the web', () => {
  const assign = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(globalThis, 'window', { value: { location: { assign } }, configurable: true });
  });
  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'window');
  });

  it('leaves the page for the login, and never answers, since the page is gone by the time it could', async () => {
    const pending = openInstagramLoginOnWeb('https://instagram.example/login', 'https://recipely.net/instagram');
    const outcome = await Promise.race([pending, Promise.resolve('still waiting')]);

    expect(assign).toHaveBeenCalledWith('https://instagram.example/login');
    expect(outcome).toBe('still waiting');
  });
});
