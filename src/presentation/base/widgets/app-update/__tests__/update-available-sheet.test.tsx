/** The optional-update prompt: it names the new version, opens the store without closing, and snoozes on "not now". */
import { Linking } from 'react-native';
import type { VersionVerdict } from '@domain/app-version/version-verdict';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { UpdateAvailableSheet } from '@presentation/base/widgets/app-update/update-available-sheet';
import { t } from '@presentation/i18n';

const verdictOf = (overrides: Partial<VersionVerdict> = {}): VersionVerdict => ({
  status: 'updateAvailable',
  reason: null,
  latestVersion: '2.1.0',
  minimumVersion: null,
  storeUrl: 'https://play.google.com/store/apps/details?id=x',
  ...overrides,
});

afterEach(() => jest.restoreAllMocks());

describe('UpdateAvailableSheet', () => {
  it('names the newest version and opens the store from "Update" without dismissing', () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const onDismiss = jest.fn();
    const { root } = renderComponent(<UpdateAvailableSheet verdict={verdictOf()} onDismiss={onDismiss} />);

    expect(textContent(root)).toContain(t().appVersion.soft.body.replace('{latest}', '2.1.0'));
    pressByText(root, t().appVersion.soft.update);

    expect(openURL).toHaveBeenCalledWith('https://play.google.com/store/apps/details?id=x');
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('snoozes on "Not now"', () => {
    const onDismiss = jest.fn();
    const { root } = renderComponent(<UpdateAvailableSheet verdict={verdictOf()} onDismiss={onDismiss} />);

    pressByLabel(root, t().appVersion.soft.notNow);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('does not print "undefined" when the backend sent no version', () => {
    const { root } = renderComponent(<UpdateAvailableSheet verdict={verdictOf({ latestVersion: null })} onDismiss={jest.fn()} />);

    expect(textContent(root).join('|')).not.toContain('undefined');
    expect(textContent(root).join('|')).not.toContain('{latest}');
  });
});
