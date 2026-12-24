/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPrepare = jest.fn(async () => undefined);
jest.mock('@application/ads/get-ads-service', () => ({ getAdsService: () => ({ prepare: mockPrepare }) }));

import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useAdsWarmup } from '@presentation/base/hooks/ads/use-ads-warmup';

describe('useAdsWarmup', () => {
  beforeEach(() => mockPrepare.mockClear());

  it('starts the consent gather and SDK init once at app start, so the first banner is not late', () => {
    renderHookIn(() => useAdsWarmup());

    expect(mockPrepare).toHaveBeenCalledTimes(1);
  });

  it('does not start it again when the app re-renders', () => {
    const hook = renderHookIn(() => useAdsWarmup());

    hook.rerender();

    expect(mockPrepare).toHaveBeenCalledTimes(1);
  });
});
