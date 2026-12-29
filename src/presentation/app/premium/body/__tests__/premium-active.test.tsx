import { Linking } from 'react-native';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { PremiumActive } from '@presentation/app/premium/body/premium-active';
import { SubscriptionManagementUrls } from '@presentation/app/premium/model/subscription-management-urls';
import { t } from '@presentation/i18n';

const MID_MONTH = '2026-12-15T12:00:00.000Z';

describe('PremiumActive', () => {
  afterEach(() => jest.restoreAllMocks());

  it('says until when the subscription runs, in a long date', () => {
    const { root } = renderComponent(<PremiumActive expiresAt={MID_MONTH} onDone={jest.fn()} />);

    const line = textContent(root).find((text) => text.startsWith('Active until'));
    expect(line).toContain('December');
    expect(line).toContain('2026');
  });

  it('shows no end date when the store gave none', () => {
    const { root } = renderComponent(<PremiumActive expiresAt={null} onDone={jest.fn()} />);

    expect(textContent(root).some((text) => text.startsWith('Active until'))).toBe(false);
    expect(textContent(root)).toContain(t().premium.activeTitle);
  });

  it('closes the page from Done', () => {
    const onDone = jest.fn();
    const { root } = renderComponent(<PremiumActive expiresAt={null} onDone={onDone} />);

    pressByLabel(root, t().premium.done);

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('opens the App Store page that manages the plan on iOS', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const { root } = renderComponent(<PremiumActive expiresAt={null} onDone={jest.fn()} />);

    pressByText(root, t().premium.manage);

    expect(open).toHaveBeenCalledWith(SubscriptionManagementUrls.apple);
  });

  it('stays quiet when the device cannot open the store page', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no handler'));
    const { root } = renderComponent(<PremiumActive expiresAt={null} onDone={jest.fn()} />);

    expect(() => pressByText(root, t().premium.manage)).not.toThrow();
    await Promise.resolve();
  });
});
