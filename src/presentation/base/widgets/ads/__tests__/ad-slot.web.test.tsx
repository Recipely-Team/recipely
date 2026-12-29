/** The web ad slot: the AdSense feed unit for free accounts, nothing for premium. */
import { renderComponent } from '@presentation/base/test-support/render-component';
import { AdSlot } from '@presentation/base/widgets/ads/ad-slot.web';

let mockIsPremium = false;
const mockBanner = jest.fn((_props: Record<string, unknown>): null => null);
jest.mock('@presentation/base/hooks/subscriptions/use-is-premium', () => ({ useIsPremium: () => mockIsPremium }));
jest.mock('@presentation/base/widgets/ads/web-banner-ad', () => ({ WebBannerAd: (props: Record<string, unknown>) => mockBanner(props) }));

beforeEach(() => {
  mockBanner.mockClear();
  mockIsPremium = false;
});

describe('AdSlot on the web', () => {
  it('mounts the AdSense unit with the slot’s label for a free account', () => {
    renderComponent(<AdSlot unitId="ca-app-pub-ignored" accessibilityLabel="Advertisement" />);

    expect(mockBanner).toHaveBeenCalledTimes(1);
    expect(mockBanner.mock.calls[0]?.[0]).toMatchObject({ accessibilityLabel: 'Advertisement' });
    expect(mockBanner.mock.calls[0]?.[0]).not.toHaveProperty('unitId');
  });

  it('mounts nothing for a premium account, so AdSense is never asked to fill a unit', () => {
    mockIsPremium = true;
    renderComponent(<AdSlot unitId="ca-app-pub-ignored" accessibilityLabel="Advertisement" />);

    expect(mockBanner).not.toHaveBeenCalled();
  });
});
