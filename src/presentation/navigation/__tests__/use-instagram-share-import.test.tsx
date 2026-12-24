/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn(), replace: jest.fn() };
let mockPathname = '/recipes';
let mockIsWeb = false;
interface MockShareIntent {
  hasShareIntent: boolean;
  shareIntent: { text?: string | null; webUrl?: string | null };
  resetShareIntent: jest.Mock;
}
let mockShare: MockShareIntent;
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, usePathname: () => mockPathname }));
jest.mock('expo-share-intent', () => ({ useShareIntentContext: () => mockShare }));
jest.mock('@infrastructure/constants/platform', () => ({ ...jest.requireActual<object>('@infrastructure/constants/platform'), isWeb: () => mockIsWeb }));

import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useInstagramShareImport } from '@presentation/navigation/use-instagram-share-import';

const REEL = 'https://www.instagram.com/reel/CxYz123/';

const sharing = (shareIntent: MockShareIntent['shareIntent'], hasShareIntent = true): MockShareIntent => ({
  hasShareIntent,
  shareIntent,
  resetShareIntent: jest.fn(),
});

describe('useInstagramShareImport', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPathname = '/recipes';
    mockIsWeb = false;
    mockShare = sharing({}, false);
  });

  it('opens the import queue with the shared Instagram link and clears the share so it cannot fire twice', () => {
    mockShare = sharing({ text: `look at this ${REEL}` });
    renderHookIn(() => useInstagramShareImport());
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/import-recipe', params: { importUrl: REEL } });
    expect(mockShare.resetShareIntent).toHaveBeenCalledTimes(1);
  });

  it('takes the page a browser shared as webUrl', () => {
    mockShare = sharing({ webUrl: 'https://example.com/menemen-tarifi' });
    renderHookIn(() => useInstagramShareImport());
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/import-recipe', params: { importUrl: 'https://example.com/menemen-tarifi' } });
  });

  it('replaces instead of pushing when the import screen is already showing, so back does not stack screens', () => {
    mockPathname = '/import-recipe';
    mockShare = sharing({ text: REEL });
    renderHookIn(() => useInstagramShareImport());
    expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: '/import-recipe', params: { importUrl: REEL } });
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('clears a share that holds no link and navigates nowhere', () => {
    mockShare = sharing({ text: 'Menemen.Tarifi' });
    renderHookIn(() => useInstagramShareImport());
    expect(mockShare.resetShareIntent).toHaveBeenCalledTimes(1);
    expect(mockRouter.push).not.toHaveBeenCalled();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('does nothing when nothing was shared', () => {
    renderHookIn(() => useInstagramShareImport());
    expect(mockShare.resetShareIntent).not.toHaveBeenCalled();
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('does nothing on the web, which has no share sheet', () => {
    mockIsWeb = true;
    mockShare = sharing({ text: REEL });
    renderHookIn(() => useInstagramShareImport());
    expect(mockRouter.push).not.toHaveBeenCalled();
    expect(mockShare.resetShareIntent).not.toHaveBeenCalled();
  });

  it('handles one share once even if the screen re-renders before the intent clears', () => {
    mockShare = sharing({ text: REEL });
    const handle = renderHookIn(() => useInstagramShareImport());
    mockPathname = '/import-recipe';
    handle.rerender();
    expect(mockRouter.push).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('handles the next share after the previous intent was cleared', () => {
    mockShare = sharing({ text: REEL });
    const handle = renderHookIn(() => useInstagramShareImport());
    mockShare = sharing({}, false);
    handle.rerender();
    mockShare = sharing({ text: 'https://www.instagram.com/reel/AbCdEf9/' });
    handle.rerender();
    expect(mockRouter.push).toHaveBeenCalledTimes(2);
  });
});
