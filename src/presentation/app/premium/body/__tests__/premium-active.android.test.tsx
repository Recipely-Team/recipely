/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('react-native/Libraries/Utilities/Platform', () => {
  const actual = jest.requireActual<{ default: object }>('react-native/Libraries/Utilities/Platform');
  return { __esModule: true, default: { ...actual.default, OS: 'android', select: (spec: Record<string, unknown>) => spec['android'] ?? spec['default'] } };
});

import { Linking } from 'react-native';
import { pressByText, renderComponent } from '@presentation/base/test-support/render-component';
import { PremiumActive } from '@presentation/app/premium/body/premium-active';
import { SubscriptionManagementUrls } from '@presentation/app/premium/model/subscription-management-urls';
import { t } from '@presentation/i18n';

describe('PremiumActive on Android', () => {
  afterEach(() => jest.restoreAllMocks());

  it('points the manage link at the Play subscriptions page', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const { root } = renderComponent(<PremiumActive expiresAt={null} onDone={jest.fn()} />);

    pressByText(root, t().premium.manage);

    expect(open).toHaveBeenCalledWith(SubscriptionManagementUrls.google);
  });
});
